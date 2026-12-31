const db = require('./db')
const { isEditPassword, isDate, isYear } = require('./validate')

const A_COUNT = 9, B_COUNT = 10, C_COUNT = 6
const A_SCORE = 47, B_SCORE = 28, C_SCORE = 23
const A_OFFSET = 4, B_OFFSET = 16, C_OFFSET = 29

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// An error whose message is shown to the user
class ApiError extends Error {}

const isLeapYear = y => ((y % 4 == 0) && (y % 100 != 0)) || (y % 400 == 0)

const escapeHtml = text => text
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;')

// ---- playlist file ----

const getPlaylistDate = dateStr => {
  const [day, month, year] = dateStr.trim().substring(8).split(' ')
  const pad = n => String(n).padStart(2, '0')
  return `${year}-${pad(MONTHS.indexOf(month) + 1)}-${pad(parseInt(day))}`
}

const isRealDate = date => isDate(date) && !isNaN(Date.parse(date)) && new Date(date).toISOString().startsWith(date)

const parseBlock = (lines, offset, count, score) =>
  lines.slice(offset, offset + count).map(line => {
    const is_new = line.indexOf('*') === 0
    const song = line.replace('*', '').replace(/(.+)\s(feat\.\s.+)(\s-\s.+)/, '$1$3 ($2)')
    const [artist, title] = song.split(' - ').map(part => escapeHtml(part.trim()))
    return { artist, title, score, is_new }
  })

const parsePlaylist = data => {
  const lines = String(data ?? '').split('\n')
  const wrongFormat = new ApiError('Wrong playlist format')
  if (lines[0].indexOf('Playlist') !== 0 || lines.length < C_OFFSET + C_COUNT) throw wrongFormat
  const date = getPlaylistDate(lines[1])
  const songs = [
    ...parseBlock(lines, A_OFFSET, A_COUNT, A_SCORE),
    ...parseBlock(lines, B_OFFSET, B_COUNT, B_SCORE),
    ...parseBlock(lines, C_OFFSET, C_COUNT, C_SCORE)
  ]
  if (!isRealDate(date) || songs.some(({ artist, title }) => !artist || !title)) throw wrongFormat
  return { date, songs }
}

// ---- queries ----

const getPlaylist = async date => ({
  ok: true,
  date,
  list: await db.query(
    `SELECT songs.id, songs.artist, songs.title, songs.date_appear, playlist.score
     FROM playlist
     JOIN songs ON songs.id = playlist.song_id
     WHERE playlist.pl_date = $1
     ORDER BY playlist.score DESC, songs.artist, songs.id`,
    [date]
  )
})

// Finds a playlist date with the given query, then returns that playlist
const getPlaylistBy = async (sql, values, notFound) => {
  const [row] = await db.query(sql, values)
  if (!row || !row.pl_date) throw new ApiError(notFound)
  return getPlaylist(row.pl_date)
}

// Adds the bonus rows of a year the first time its charts are opened
const ensureBonuses = async year => {
  // Seeding a future year would stop the years before it from being seeded
  if (Number(year) > new Date(Date.now() + 24 * 60 * 60 * 1000).getUTCFullYear()) return
  const [{ count }] = await db.query('SELECT COUNT(*)::int AS count FROM bonuses WHERE max_date >= $1', [`${year}-01-01`])
  if (count > 0) return
  const bonuses = [['01-01', 150], ['01-31', 135], [`02-${isLeapYear(year) ? 29 : 28}`, 120], ['03-31', 105], ['04-30', 90], ['05-31', 75], ['06-30', 150], ['07-31', 120], ['08-31', 90], ['09-30', 60], ['10-31', 30], ['11-30', 0]]
  await db.query(
    'INSERT INTO bonuses (max_date, bonus) SELECT * FROM unnest($1::date[], $2::int[]) ON CONFLICT (max_date) DO NOTHING',
    [bonuses.map(([day]) => `${year}-${day}`), bonuses.map(([, bonus]) => bonus)]
  )
}

// Every song of the year ($1 to $2): its scores plus a bonus that depends on its last week in the playlist
const YEAR_TOTALS = `
  SELECT id, artist, title, score + COALESCE((
      SELECT bonus FROM bonuses WHERE max_date < last_date + 6 ORDER BY max_date DESC LIMIT 1
    ), 0) AS total, max_score
  FROM (
    SELECT songs.id, songs.artist, songs.title, SUM(playlist.score)::int AS score,
      MAX(playlist.score) AS max_score, MAX(playlist.pl_date) AS last_date
    FROM songs
    JOIN playlist ON playlist.song_id = songs.id
    WHERE playlist.pl_date BETWEEN $1 AND $2
    GROUP BY songs.id
  ) AS year_songs`

const TOP100 = `
  SELECT artist, title, total, max_score
  FROM (${YEAR_TOTALS}) AS totals
  ORDER BY total DESC, artist, id
  LIMIT 100`

const TOP10_ARTISTS = `
  SELECT (ARRAY_AGG(artist ORDER BY total DESC, id))[1] AS artist, SUM(total)::int AS artist_total, COUNT(*)::int AS songs
  FROM (${YEAR_TOTALS}) AS totals
  GROUP BY totals.artist
  ORDER BY artist_total DESC, totals.artist
  LIMIT 10`

const getYearChart = async (year, sql, notFound) => {
  await ensureBonuses(year)
  const list = await db.query(sql, [`${year}-01-01`, `${year}-12-31`])
  if (list.length === 0) throw new ApiError(notFound)
  return { ok: true, year, list }
}

const uploadPlaylist = data => {
  const { date, songs } = parsePlaylist(data)
  return db.transaction(async query => {
    // One upload at a time, so the same playlist can't be added twice
    await query('LOCK TABLE playlist IN SHARE ROW EXCLUSIVE MODE')
    const [exists] = await query('SELECT 1 FROM playlist WHERE pl_date = $1 LIMIT 1', [date])
    if (exists) throw new ApiError(`Playlist dated ${date} already exists`)
    for (const { artist, title, score, is_new } of songs) {
      let [song] = await query('SELECT id FROM songs WHERE title = $1 AND artist = $2 ORDER BY id LIMIT 1', [title, artist])
      if (!song) [song] = await query('INSERT INTO songs (title, artist) VALUES ($1, $2) RETURNING id', [title, artist])
      await query('INSERT INTO playlist (song_id, pl_date, score) VALUES ($1, $2, $3)', [song.id, date, score])
      if (is_new) await query('UPDATE songs SET date_appear = $1 WHERE id = $2', [date, song.id])
    }
    return { ok: true, pl_date: date }
  })
}

// Also deletes the songs that were only in this playlist
const deletePlaylist = date => db.transaction(async query => {
  await query('LOCK TABLE playlist IN SHARE ROW EXCLUSIVE MODE')
  const deleted = await query('DELETE FROM playlist WHERE pl_date = $1 RETURNING song_id', [date])
  await query(
    'DELETE FROM songs WHERE id = ANY($1::int[]) AND NOT EXISTS (SELECT 1 FROM playlist WHERE song_id = songs.id)',
    [deleted.map(row => row.song_id)]
  )
  return { ok: true }
})

const run = ({ action, current_date, pl_date, year, password, data }) => {
  if (['upload', 'delete'].includes(action) && !isEditPassword(password)) throw new ApiError('Wrong password')
  if (['prev', 'next', 'previous', 'delete'].includes(action) && !isDate(pl_date)) throw new ApiError('Wrong date')
  if (current_date && !isDate(current_date)) throw new ApiError('Wrong date')
  if (['top100', 'top10artists'].includes(action) && !isYear(year)) throw new ApiError('Wrong year')

  switch (action) {
    case 'current':
      return current_date
        ? getPlaylistBy('SELECT MAX(pl_date) AS pl_date FROM playlist WHERE pl_date <= $1', [current_date], `Playlist dated ${current_date} does not exist`)
        : getPlaylistBy('SELECT MAX(pl_date) AS pl_date FROM playlist WHERE pl_date <= CURRENT_DATE', [], 'Playlist does not exist')
    case 'latest':
      return getPlaylistBy('SELECT MAX(pl_date) AS pl_date FROM playlist', [], 'Playlist does not exist')
    case 'prev':
      return getPlaylistBy('SELECT MAX(pl_date) AS pl_date FROM playlist WHERE pl_date < $1', [pl_date], 'This is the oldest playlist')
    case 'next':
      return getPlaylistBy('SELECT MIN(pl_date) AS pl_date FROM playlist WHERE pl_date > $1', [pl_date], 'This is the latest playlist')
    case 'previous':
      return getPlaylistBy('SELECT MAX(pl_date) AS pl_date FROM playlist WHERE pl_date <= $1::date - 7', [pl_date], 'No playlist 7 days or more before this date')
    case 'top100':
      return getYearChart(year, TOP100, 'No data for top 100 that year')
    case 'top10artists':
      return getYearChart(year, TOP10_ARTISTS, 'No data for top 10 that year')
    case 'upload':
      return uploadPlaylist(data)
    case 'delete':
      return deletePlaylist(pl_date)
    default:
      throw new ApiError('Wrong action')
  }
}

module.exports = async (req, res) => {
  try {
    res.json(await run(req.body))
  } catch (err) {
    if (err instanceof ApiError) {
      res.json({ error: err.message })
      return
    }
    console.error('Playlist API error:', req.body.action, err.message)
    res.json({ error: 'Database error, please try again' })
  }
}
