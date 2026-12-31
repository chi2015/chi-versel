/*TODO LIST: 

albums: optimize fields props, choosedate - list, move ok to choosedate (?)
playlist: css fixes
itunes100: fix 206 responses
main: remove consoles, refactoring

*/

const express = require('express')
const bodyParser = require('body-parser')
const path = require('path')
//const PORT = 3000 /* for local */
const PORT = process.env.PORT || 5000

const cool = require('cool-ascii-faces')
const menu = require('./menu')

const mysql = require('mysql')

const formidable = require('formidable')

require('ejs')

// Mini-app static files: index.html and other un-hashed files are never cached
// (weak size+mtime ETags can wrongly 304 a new index.html that has the same size),
// while content-hashed bundles (index-1a2b3c4d.js, main.1a2b3c4d.chunk.js) are immutable.
const HASHED = /[.-][0-9a-f]{8,}\.(?:chunk\.)?[a-z0-9]+$/i
const appStatic = dir => express.static(path.join(__dirname, dir), {
  etag: false,
  lastModified: false,
  setHeaders(res, filePath) {
    res.setHeader('Cache-Control', HASHED.test(path.basename(filePath))
      ? 'public, max-age=31536000, immutable'
      : 'no-store')
  }
})

// Edits need the password from the environment. If it isn't configured, nothing is allowed.
const isEditPassword = value => Boolean(process.env.EDIT_PWAD) && value === process.env.EDIT_PWAD
const isId = value => /^\d+$/.test(String(value))
const isYear = value => /^\d{4}$/.test(String(value))
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value))

// All values go into SQL as `?` placeholders, never by string interpolation.
const ALBUM_FIELDS = ['artist', 'title', 'year', 'month', 'itunes_link', 'copyright']
const albumsListQuery = (year, month) => {
  const filters = [['year', parseInt(year)], ['month', parseInt(month)]].filter(([, value]) => Boolean(value))
  const where = filters.map(([field]) => `${field}=?`).join(' AND ')
  return {
    sql: `SELECT id, artist, title, year, month, itunes_link, copyright FROM albums${where ? ` WHERE ${where}` : ''}`,
    values: filters.map(([, value]) => value)
  }
}

const app = express()
  .use(express.static(path.join(__dirname, 'public')))
  .use(bodyParser.urlencoded({ extended: false }))
  .use('/albums', appStatic('albums'))
  .use('/playlist', appStatic('playlist'))
  .use('/itunes100', express.static(path.join(__dirname, 'itunes100')))
  .use('/itunes100/:country', express.static(path.join(__dirname, 'itunes100')))
  .use('/bbb', express.static(path.join(__dirname, 'bbb')))
  .use('/citadels', appStatic('citadels'))
  .use('/m-combinations', express.static(path.join(__dirname, 'm-combinations')))
  .use('/mafia-random-number', express.static(path.join(__dirname, 'mafia-random-number')))
  .use('/mafia-random-card', express.static(path.join(__dirname, 'mafia-random-card')))
  .use('/poker-chips-counter', appStatic('poker-chips-counter'))
  .use('/superfrog', appStatic('superfrog'))
  .use('/metromap-builder', appStatic('metromap-builder'))
  .use('/monopoly-for-one', appStatic('monopoly-for-one'))
  .set('views', path.join(__dirname, 'views'))
  .set('view engine', 'ejs')
  .get('/', (req, res) => res.render('pages/chi', { menu }))
  .get('/chi', (req, res) => res.render('pages/chi', { menu }))
  .get('/cool', (req, res) => res.send(cool()))
  .get('/api/neon-copy', require('./neon-copy'))
  .post('/api/albums-new', (req, res) => {
  	const form = new formidable.IncomingForm()
  	form.parse(req, (err, fields) => {
  		res.setHeader('Content-Type', 'application/json')
  		if (err) {
  			res.end(JSON.stringify({ error: 'Wrong request' }))
  			return
  		}
  		const { id, action, year, month, pass } = fields
  		if (['add', 'edit'].indexOf(action) === -1) {
  			res.end(JSON.stringify({ error: 'Wrong action' }))
  			return
  		}
  		if (!isEditPassword(pass)) {
  			res.end(JSON.stringify({ error: 'Wrong password' }))
  			return
  		}
  		if (action === 'edit' && !isId(id)) {
  			res.end(JSON.stringify({ error: 'Wrong album id' }))
  			return
  		}
  		const con = mysql.createConnection({
  			host: "gator4255.hostgator.com",
  			database: "chitwofo_playlist",
  			user: "chitwofo_247",
  			password: process.env.HOSTGATOR_PWAD
  		})
  		con.connect(err => {
  			if (err) {
  				res.end(JSON.stringify({ error: 'Error connect to DB' }))
  				return
  			}
  			const values = ALBUM_FIELDS.map(f => String(fields[f] ?? ''))
  			const query = action === 'add'
  				? `INSERT INTO albums (${ALBUM_FIELDS.join(', ')}) VALUES (${ALBUM_FIELDS.map(() => '?').join(', ')})`
  				: `UPDATE albums SET ${ALBUM_FIELDS.map(f => `${f}=?`).join(', ')} WHERE id=?`
  			con.query(query, action === 'add' ? values : [...values, id], (err, result) => {
  				res.end(JSON.stringify(err ? { error: 'Error updating albums'} : { ok: true, id: result.insertId, year, month }))
  				con.end()
  			})
  		})
  	})
  })
  .post('/api/albums', (req, res) => {
  	const { id, action, year, month, pass } = req.body
  	if (['list', 'delete'].indexOf(action) === -1) {
  			res.end(JSON.stringify({ error: 'Wrong action' }))
  			return
  		}
  	if (action === 'delete' && !isEditPassword(pass)) {
  		res.end(JSON.stringify({ error: 'Wrong password' }))
  		return
  	}
  	if (action === 'delete' && !isId(id)) {
  		res.end(JSON.stringify({ error: 'Wrong album id' }))
  		return
  	}
  	const con = mysql.createConnection({
  		host: "gator4255.hostgator.com",
  		database: "chitwofo_playlist",
  		user: "chitwofo_247",
  		password: process.env.HOSTGATOR_PWAD
  	})
  	con.connect(err => {
  		if (err) {
  		 con.end()
  		 res.end(JSON.stringify({ error: 'Uknown error'}))
  		 return
  		}
  		res.setHeader('Content-Type', 'application/json')
  		
  		switch (action) {
  			case 'list': {
  				const { sql, values } = albumsListQuery(year, month)
  				con.query(sql, values, (err, result) => {
  					res.end(JSON.stringify(err ? { error: 'Error get albums list'} : { ok: true, albums: result }))
  					con.end()
  				})
  				break
  			}
  			case 'delete':
  				con.query('DELETE FROM albums WHERE id=?', [id], (err, result) => {
  					res.end(JSON.stringify(err ? { error: 'Error deleting album' } : { ok: true, id }))
  					con.end()
  				})
  		}
  	})
  })
  .post('/api/playlist', (req, res) => {
  	res.setHeader('Content-Type', 'application/json')
  	const { action, current_date, pl_date, year, password, data } = req.body
  	
  	if (['upload', 'delete'].includes(action) && !isEditPassword(password)) {
  		res.end(JSON.stringify({ error: 'Wrong password' }))
  		return
  	}
  	if (['prev', 'next', 'previous', 'delete'].includes(action) && !isDate(pl_date) || current_date && !isDate(current_date)) {
  		res.end(JSON.stringify({ error: 'Wrong date' }))
  		return
  	}
  	if (['top100', 'top10artists'].includes(action) && !isYear(year)) {
  		res.end(JSON.stringify({ error: 'Wrong year' }))
  		return
  	}
  	
  	const con = mysql.createConnection({
  		host: "gator4255.hostgator.com",
  		database: "chitwofo_playlist",
  		user: "chitwofo_247",
  		password: process.env.HOSTGATOR_PWAD,
  		dateStrings: true
  	})
  	
  	const pl_get = date => {
  		const query_get = `SELECT songs.id, songs.artist, songs.title, songs.date_appear, playlist.score
		FROM songs
		LEFT JOIN playlist ON songs.id = playlist.song_id
		WHERE playlist.pl_date = ?
		ORDER BY playlist.score DESC , songs.artist ASC`
			con.query(query_get, [date], (err, result) => {
  				res.end(JSON.stringify(err ? {error: 'Error get playlist data'} : { ok: true, date: date, list: result }))
  				con.end()
			})
  	}
  	
  	const isLeapYear = y => ((y % 4 == 0) && (y % 100 != 0)) || (y % 400 == 0)
  	
  	const check_bonus = cbk => {
  		// Seeding a future year would stop the years before it from being seeded
  		if (Number(year) > new Date(Date.now() + 24 * 60 * 60 * 1000).getUTCFullYear()) {
  			cbk()
  			return
  		}
  		const query_bonus = `SELECT COUNT(1) AS cnt FROM bonuses WHERE max_date >= ?`
  		con.query(query_bonus, [`${year}-01-01`], (err, result) => {
  			if (err) {
  				con.end()
  				res.end(JSON.stringify({ error: 'Error '}))
  				return
  			}
  			if (result[0].cnt === 0) {
  				const lastFeb = isLeapYear(year) && 29 || 28
  				const bonuses = [['01-01', 150], ['01-31', 135], [`02-${lastFeb}`, 120], ['03-31', 105], ['04-30', 90], ['05-31', 75], ['06-30', 150], ['07-31', 120], ['08-31', 90], ['09-30', 60], ['10-31', 30], ['11-30', 0]]
  					.map(([day, bonus]) => [`${year}-${day}`, bonus])
  				con.query('INSERT INTO bonuses (max_date, bonus) VALUES ?', [bonuses], (err, result) => {
  					if (err) {
  						con.end()
  						res.end(JSON.stringify({ error: 'Error '}))
  						return
  					}
  					cbk()
  				})
  			} else {
  				cbk()
  			}
  		})
  	}
  	
  	const monthStrs = {
  		January: '01',
  		February: '02',
  		March: '03',
  		April: '04',
  		May: '05',
  		June: '06',
  		July: '07',
  		August: '08',
  		September: '09',
  		October: '10',
  		November: '11',
  		December: '12'
  	}
  	
  	const getPlaylistDate = dateStr => {
  		const [day, month, year] = dateStr.trim().substring(8).split(' ')
  		return `${year}-${monthStrs[month]}-${parseInt(day) < 10 ? `0${parseInt(day)}` : parseInt(day)}`
  	}
  	
  	const A_COUNT = 9, B_COUNT = 10, C_COUNT = 6
  	const A_SCORE = 47, B_SCORE = 28, C_SCORE = 23
  	const A_OFFSET = 4, B_OFFSET = 16, C_OFFSET = 29
  	
  	const preparePlaylist = pl_data => {
  		const dataArr = String(pl_data ?? '').split('\n')
  		const lastLine = C_OFFSET + C_COUNT
  		if (dataArr[0].indexOf('Playlist') !== 0 || dataArr.length < lastLine) {
  			res.end(JSON.stringify({ error: 'Wrong playlist format' }))
  			return false
  		}
  		const date = getPlaylistDate(dataArr[1])
  		const songs = [...prepareBlock(dataArr, A_OFFSET, A_COUNT, A_SCORE), ...prepareBlock(dataArr, B_OFFSET, B_COUNT, B_SCORE), ...prepareBlock(dataArr, C_OFFSET, C_COUNT, C_SCORE)]
  		if (!isDate(date) || songs.some(({ artist, title }) => !artist || !title)) {
  			res.end(JSON.stringify({ error: 'Wrong playlist format' }))
  			return false
  		}
		return { date, songs }
  	}
  	
  	const escapeHtml = text => text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  	
  	const prepareBlock = (arr, offset, count, score) => {
  		let ret = []
  		for (let i = offset; i<offset+count; i++) {
  			const is_new = arr[i].indexOf('*') === 0
  			const song = arr[i].replace('*', '').replace(/(.+)\s(feat\.\s.+)(\s-\s.+)/, "$1$3 ($2)")
  			const [artist, title] = song.split(' - ').map(escapeHtml)
  			ret.push({ artist, title, score, is_new })
  		}
  		return ret
  	}
  	
  	const insertPlaylistItem = (song_id, date, score, is_new) => {
  		const ins_query = `INSERT INTO playlist (song_id, pl_date, score) VALUES (?, ?, ?)`
  		con.query(ins_query, [song_id, date, score], (err, res_ins) => {
  			if (err) {
  				con.end()
  				res.end(JSON.stringify({ error: 'Error adding playlist'}))
  				return
  			}
  			if (is_new) {
  				const upd_query = `UPDATE songs SET date_appear = ? WHERE id = ?`
  				con.query(upd_query, [date, song_id], (err, res_upd) => {
  					if (err) {
  						con.end()
  						res.end(JSON.stringify({ error: 'Error updating playlist'}))
  						return
  					}
  					updateInsertedCount(date)
  				})
  			} else {
  				updateInsertedCount(date)
  			}
  		})
  	}
  	
  	let count_inserted = 0
  	
  	const updateInsertedCount = date => {
  		count_inserted++
  		if (count_inserted === A_COUNT + B_COUNT + C_COUNT) {
  			con.end()
  			res.end(JSON.stringify({ ok: true, pl_date: date }))
  		}
  	}
  	  	
  	let query = ''
  	
  	
  	switch (action) {
  		case 'current':
  		case 'latest':
  			con.connect(err => {
  				if (err) {
  				con.end()
  				res.end(JSON.stringify({ error: 'Could not connect database' }))
  				return
  				}
  				const latest = action === 'latest'
  				query = latest ? `SELECT MAX(pl_date) AS pl_date
									FROM playlist` :
								   `SELECT DISTINCT pl_date
									FROM playlist
									WHERE pl_date <= ${current_date ? '?' : 'NOW()'} ORDER BY pl_date DESC LIMIT 1`
				con.query(query, !latest && current_date ? [current_date] : [], (err, result) => {
					if (err) {
						con.end()
						res.end(JSON.stringify({ error: 'Error get playlist date query' }))
						return
					}
  					if (result.length === 0) {
  						con.end()
  						res.end(JSON.stringify({ error: `Playlist dated ${current_date} does not exist` }))
  						return
  					}
  					pl_get(result[0].pl_date)
				})
  			})
  			break
  		case 'prev':
  		case 'next':
  			con.connect(err => {
  				if (err) {
  				con.end()
  				res.end(JSON.stringify({ error: 'Could not connect database' }))
  				return
  				}
  				const is_prev = action === 'prev'
  				const less_or_more = is_prev ? "<" : ">"
    			const sort_order = is_prev ? "DESC" : "ASC"
  				query = `SELECT DISTINCT pl_date
									FROM playlist
									WHERE pl_date ${less_or_more} ? ORDER BY pl_date ${sort_order} LIMIT 1`
				con.query(query, [pl_date], (err, result) => {
					if (err) {
						con.end()
						res.end(JSON.stringify({ error: 'Error get playlist date query' }))
						return
					}
  					if (result.length === 0) {
  						con.end()
  						const errWhat = is_prev ? 'oldest' : 'latest'
  						res.end(JSON.stringify({ error: `This is the ${errWhat} playlist` }))
  						return
  					}
  					pl_get(result[0].pl_date)
				})
  			})
  			break
  		case 'previous':
  			con.connect(err => {
  				if (err) {
  					con.end()
  					res.end(JSON.stringify({ error: 'Could not connect database' }))
  					return
  				}
  				query = `SELECT DISTINCT pl_date
									FROM playlist
									WHERE pl_date <= DATE_SUB(?, INTERVAL 7 DAY) ORDER BY pl_date DESC LIMIT 1`
				con.query(query, [pl_date], (err, result) => {
					if (err) {
						con.end()
						res.end(JSON.stringify({ error: 'Error get playlist date query' }))
						return
					}
  					if (result.length === 0) {
  						con.end()
  						res.end(JSON.stringify({ error: 'No playlist 7 days or more before this date' }))
  						return
  					}
  					pl_get(result[0].pl_date)
				})
  			})
  			break
  		case 'top100':
  			con.connect(err => {
  				if (err) {
  					con.end()
  					res.end(JSON.stringify({ error: 'Could not connect database' }))
  					return
  				}
  				check_bonus(() => {
  					query = `SELECT songs.artist AS artist, songs.title AS title, SUM( playlist.score ) + (
SELECT bonus
FROM bonuses
WHERE max_date < date_add( MAX( playlist.pl_date ) , INTERVAL 6
DAY )
ORDER BY max_date DESC
LIMIT 1 ) AS total,
MAX(playlist.score) AS max_score
FROM songs
INNER JOIN playlist ON playlist.song_id = songs.id
WHERE playlist.pl_date
BETWEEN ?
AND ?
GROUP BY songs.id
ORDER BY total DESC , artist ASC
LIMIT 100`

  			
  			con.query(query, [`${year}-01-01`, `${year}-12-31`], (err, result) => {
				if (err) {
					con.end()
					res.end(JSON.stringify({ error: 'Error get top 100 data' }))
					return
				}
				if (result.length === 0) {
					con.end()
					res.end(JSON.stringify({ error: 'No data for top 100 that year' }))
					return
				}
  				res.end(JSON.stringify({ ok: true, year, list: result }))
  				con.end()
			})
    })
  				
  				})
  				
  			break
			
			case 'top10artists':
			
			con.connect(err => {
  				if (err) {
  					con.end()
  					res.end(JSON.stringify({ error: 'Could not connect database' }))
  					return
  				}
  				check_bonus(() => {
  					query = `SELECT artist, SUM(total) AS artist_total, COUNT(title) AS songs FROM (SELECT songs.artist AS artist, songs.title AS title, SUM( playlist.score ) + (
SELECT bonus
FROM bonuses
WHERE max_date < date_add( MAX( playlist.pl_date ) , INTERVAL 6
DAY )
ORDER BY max_date DESC
LIMIT 1 ) AS total
FROM songs
INNER JOIN playlist ON playlist.song_id = songs.id
WHERE playlist.pl_date
BETWEEN ?
AND ?
GROUP BY songs.id
ORDER BY total DESC , artist ASC
) top100 GROUP BY top100.artist ORDER BY artist_total DESC LIMIT 10`

  			
  			con.query(query, [`${year}-01-01`, `${year}-12-31`], (err, result) => {
				if (err) {
					con.end()
					res.end(JSON.stringify({ error: 'Error get top 10 artists data' }))
					return
				}
				if (result.length === 0) {
					con.end()
					res.end(JSON.stringify({ error: 'No data for top 10 that year' }))
					return
				}
  				res.end(JSON.stringify({ ok: true, year, list: result }))
  				con.end()
			})
    })
  				
  				
  				})
  				
  			break
  		case 'upload':
  				const { songs, date } = preparePlaylist(data)
  				if (!songs || !date) return
  				const query_date = `SELECT COUNT(pl_date) AS cnt FROM playlist WHERE pl_date=?`
  				con.query(query_date, [date], (err, result) => {
  				 if (err) {
  				 	con.end()
					res.end(JSON.stringify({ error: 'Error' }))
					return
  				 }
  				 if (result[0].cnt > 0) {
  				 con.end()
  					res.end(JSON.stringify({ error: `Playlist dated ${date} already exists` }))
  					return
  				 } else {
  				 songs.forEach(({ artist, title, is_new, score }) => {
  					const query_select_song_id = `SELECT id FROM songs WHERE title = ? AND artist = ?`
  					con.query(query_select_song_id, [title, artist], (err, result) => {
  						if (err) {
  							con.end()
							res.end(JSON.stringify({ error: 'Error' }))
							return
  						}
  						let songId
  						if (result.length > 0) {
  							songId = result[0].id
  							insertPlaylistItem(songId, date, score, is_new)
  						} else {
  							const query_insert_song = `INSERT INTO songs (title, artist) VALUES (?, ?)`
  							con.query(query_insert_song, [title, artist], (err, result_ins) => {
  								if (err) {
  									con.end()
  									res.end(JSON.stringify({ error: 'Error' }))
  									return
  								}
  								songId = result_ins.insertId
  								insertPlaylistItem(songId, date, score, is_new)
  							})
  						}
  					})
  				})
  				 }
  				
  				})
  				
  				break
  		case 'delete':
  			con.connect(err => {
  				if (err) {
  					con.end()
  					res.end(JSON.stringify({ error: 'Could not connect database' }))
  					return
  				}
  				const query_songs = `SELECT song_id, COUNT(1) AS cnt FROM playlist GROUP BY song_id HAVING cnt = 1 AND MAX(pl_date) = ?`
  				con.query(query_songs, [pl_date], (err, songs) => {
  					if (err) {
  						con.end()
						res.end(JSON.stringify({ error: 'Error' }))
						return
  					}
  					const query_del = `DELETE FROM playlist WHERE pl_date=?`
  					con.query(query_del, [pl_date], (err, result) => {
  						if (err) {
  							con.end()
							res.end(JSON.stringify({ error: 'Error' }))
							return
  						}
  						if (songs.length > 0) {
  							const query_del_songs = `DELETE FROM songs WHERE id IN (?)`
  							con.query(query_del_songs, [songs.map(s => s.song_id)], (err, result) => {
  								con.end()
  								res.end(JSON.stringify(err ? { error: 'Error' } : { ok: true }))
  							})
  						} else {
  							con.end()
  							res.end(JSON.stringify({ ok: true }))
  						}
  					})
  				})
  			})
  			break
  		default:
  			con.end()
  			res.end(JSON.stringify({ error: 'Wrong action' }))
  	}
  })

module.exports = app

if (require.main === module) {
  app.listen(PORT, () => console.log(`Listening on ${ PORT }`))
}
