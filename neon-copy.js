// TEMPORARY: copies the HostGator MySQL data to Neon once, then compares both. Remove after the move.
// Safe to call repeatedly: it copies only into an empty database and never changes HostGator.
const fs = require('fs')
const path = require('path')
const mysql = require('mysql')
const db = require('./db')

const TABLES = {
  songs: ['id', 'artist', 'title', 'date_appear'],
  playlist: ['id', 'pl_date', 'song_id', 'score'],
  bonuses: ['id', 'max_date', 'bonus'],
  albums: ['id', 'artist', 'title', 'year', 'month', 'itunes_link', 'copyright']
}
const TYPES = { artist: 'text', title: 'text', itunes_link: 'text', copyright: 'text', date_appear: 'date', pl_date: 'date', max_date: 'date' }
const ZERO_DATE = '0000-00-00'

const readMysql = async () => {
  const con = mysql.createConnection({
    host: 'gator4255.hostgator.com', database: 'chitwofo_playlist', user: 'chitwofo_247',
    password: process.env.HOSTGATOR_PWAD, dateStrings: true, charset: 'utf8mb4'
  })
  try {
    const data = {}
    for (const [table, columns] of Object.entries(TABLES)) {
      const rows = await new Promise((resolve, reject) =>
        con.query(`SELECT ${columns.join(', ')} FROM ${table} ORDER BY id`, (err, result) => err ? reject(err) : resolve(result)))
      data[table] = rows.map(row => ({ ...row }))
    }
    data.skippedBonuses = data.bonuses.filter(row => row.max_date === ZERO_DATE).length
    data.bonuses = data.bonuses.filter(row => row.max_date !== ZERO_DATE)
    data.songs.forEach(row => {
      row.artist = row.artist.trim()
      row.title = row.title.trim()
      if (row.date_appear === ZERO_DATE) row.date_appear = null
    })
    return data
  } finally {
    con.end()
  }
}

const copy = source => db.transaction(async query => {
  await query('SELECT pg_advisory_xact_lock(247)')
  for (const statement of fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8').replace(/^--.*$/gm, '').split(';')) {
    if (statement.trim()) await query(statement)
  }
  const [{ used }] = await query('SELECT EXISTS (SELECT 1 FROM songs) OR EXISTS (SELECT 1 FROM playlist) OR EXISTS (SELECT 1 FROM albums) OR EXISTS (SELECT 1 FROM bonuses) AS used')
  if (used) return false
  for (const [table, columns] of Object.entries(TABLES)) {
    await query(
      `INSERT INTO ${table} (${columns.join(', ')}) SELECT * FROM unnest(${columns.map((c, i) => `$${i + 1}::${TYPES[c] || 'int'}[]`).join(', ')})`,
      columns.map(c => source[table].map(row => row[c]))
    )
    await query(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), (SELECT MAX(id) FROM ${table}))`)
  }
  return true
})

module.exports = async (req, res) => {
  try {
    const source = await readMysql()
    const copied = await copy(source)
    const tables = {}
    for (const [table, columns] of Object.entries(TABLES)) {
      const target = new Map((await db.query(`SELECT ${columns.join(', ')} FROM ${table}`)).map(row => [row.id, JSON.stringify(row)]))
      const different = source[table].filter(row => target.get(row.id) !== JSON.stringify(row)).length
      tables[table] = { hostgator: source[table].length, neon: target.size, different }
    }
    const [{ latest }] = await db.query('SELECT MAX(pl_date) AS latest FROM playlist')
    res.json({ copied, tables, skippedBonuses: source.skippedBonuses, latest })
  } catch (err) {
    console.error('Copy failed:', err.message)
    res.json({ error: err.code || 'Copy failed' })
  }
}
