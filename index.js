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

const playlist = require('./playlist-api')
const { albums, albumsNew } = require('./albums-api')
const backup = require('./backup')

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
  .get('/api/backup', backup)
  .post('/api/albums-new', albumsNew)
  .post('/api/albums', albums)
  .post('/api/playlist', playlist)

module.exports = app

if (require.main === module) {
  app.listen(PORT, () => console.log(`Listening on ${ PORT }`))
}
