// Weekly backup of the database: one .sql file in the private Vercel Blob store.
// Anyone can call it, so it returns no data and does nothing if the last backup is recent.
const fs = require('fs')
const path = require('path')
const { put } = require('@vercel/blob')
const db = require('./db')

const MIN_DAYS = 6

// Parents first, so the file can be restored from top to bottom
const TABLES = {
  songs: ['id', 'artist', 'title', 'date_appear'],
  playlist: ['id', 'pl_date', 'song_id', 'score'],
  bonuses: ['id', 'max_date', 'bonus'],
  albums: ['id', 'artist', 'title', 'year', 'month', 'itunes_link', 'copyright']
}

const literal = value => {
  if (value === null) return 'NULL'
  return typeof value === 'number' ? String(value) : `'${String(value).replace(/'/g, "''")}'`
}

const buildSql = async query => {
  const parts = [
    '-- Backup of the chi247 playlist and albums database.',
    '-- To restore, run this file in an empty Postgres database.',
    'BEGIN;',
    'SET LOCAL standard_conforming_strings = on;',
    fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')
  ]
  for (const [table, columns] of Object.entries(TABLES)) {
    const rows = await query(`SELECT ${columns.join(', ')} FROM ${table} ORDER BY id`)
    parts.push(`-- ${table}: ${rows.length} rows`)
    for (let i = 0; i < rows.length; i += 500) {
      const values = rows.slice(i, i + 500).map(row => `(${columns.map(c => literal(row[c])).join(', ')})`)
      parts.push(`INSERT INTO ${table} (${columns.join(', ')}) VALUES\n${values.join(',\n')};`)
    }
    if (rows.length > 0) parts.push(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), ${rows[rows.length - 1].id});`)
  }
  parts.push('COMMIT;', '')
  return parts.join('\n')
}

const run = () => db.transaction(async query => {
  // All tables are read as they were at one moment
  await query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')
  await query('CREATE TABLE IF NOT EXISTS backups (created_at timestamptz PRIMARY KEY DEFAULT now(), file text NOT NULL)')
  const [{ locked }] = await query('SELECT pg_try_advisory_xact_lock(248) AS locked')
  if (!locked) return 'Skipped: a backup is running'
  const [recent] = await query('SELECT 1 FROM backups WHERE created_at > now() - make_interval(days => $1)', [MIN_DAYS])
  if (recent) return 'Skipped: the last backup is recent'

  const sql = await buildSql(query)
  const file = `playlist-albums-${new Date().toISOString().slice(0, 10)}.sql`
  await put(file, sql, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/sql' })
  await query('INSERT INTO backups (file) VALUES ($1)', [file])
  return `Saved: ${file}, ${Math.round(Buffer.byteLength(sql) / 1024)} KB`
})

module.exports = async (req, res) => {
  res.set('Cache-Control', 'no-store')
  try {
    const result = await run()
    console.log(`Backup: ${result}`)
    res.type('text').send(result)
  } catch (err) {
    console.error('Backup failed:', err.message)
    res.status(500).type('text').send('Backup failed')
  }
}
