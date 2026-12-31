const formidable = require('formidable')
const db = require('./db')
const { isEditPassword, isId } = require('./validate')

const FIELDS = ['artist', 'title', 'year', 'month', 'itunes_link', 'copyright']

const dbError = (res, message) => err => {
  console.error('Albums API error:', err.message)
  res.json({ error: message })
}

// POST /api/albums: list and delete
const albums = (req, res) => {
  const { id, action, year, month, pass } = req.body
  if (action === 'list') {
    const filters = [['year', parseInt(year)], ['month', parseInt(month)]].filter(([, value]) => Boolean(value))
    const where = filters.map(([field], i) => `${field} = $${i + 1}`).join(' AND ')
    return db.query(
      `SELECT id, ${FIELDS.join(', ')} FROM albums ${where ? `WHERE ${where}` : ''} ORDER BY id`,
      filters.map(([, value]) => value)
    ).then(list => res.json({ ok: true, albums: list }), dbError(res, 'Error get albums list'))
  }
  if (action !== 'delete') return res.json({ error: 'Wrong action' })
  if (!isEditPassword(pass)) return res.json({ error: 'Wrong password' })
  if (!isId(id)) return res.json({ error: 'Wrong album id' })
  return db.query('DELETE FROM albums WHERE id = $1', [id])
    .then(() => res.json({ ok: true, id }), dbError(res, 'Error deleting album'))
}

// POST /api/albums-new (multipart form): add and edit
const albumsNew = (req, res) => {
  new formidable.IncomingForm().parse(req, (err, fields) => {
    if (err) return res.json({ error: 'Wrong request' })
    const { id, action, year, month, pass } = fields
    if (!['add', 'edit'].includes(action)) return res.json({ error: 'Wrong action' })
    if (!isEditPassword(pass)) return res.json({ error: 'Wrong password' })
    if (action === 'edit' && !isId(id)) return res.json({ error: 'Wrong album id' })
    const values = FIELDS.map(f => String(fields[f] ?? ''))
    const saved = action === 'add'
      ? db.query(`INSERT INTO albums (${FIELDS.join(', ')}) VALUES (${FIELDS.map((f, i) => `$${i + 1}`).join(', ')}) RETURNING id`, values)
      : db.query(`UPDATE albums SET ${FIELDS.map((f, i) => `${f} = $${i + 1}`).join(', ')} WHERE id = $${FIELDS.length + 1} RETURNING id`, [...values, id])
    saved.then(
      ([album]) => res.json(album ? { ok: true, id: album.id, year, month } : { error: 'Album not found' }),
      dbError(res, 'Error updating albums')
    )
  })
}

module.exports = { albums, albumsNew }
