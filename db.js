// Postgres (Neon, connected to the Vercel project through the Marketplace).
const { Pool, types } = require('pg')

// Return DATE columns as plain 'YYYY-MM-DD' strings, not as Date objects
types.setTypeParser(types.builtins.DATE, value => value)

let pool
const getPool = () => {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.CHI247_STORAGE_DATABASE_URL,
      max: 3,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 15000
    })
    // An idle connection dropped by the server (Neon goes to sleep) must not crash the app
    pool.on('error', err => console.error('Database connection lost:', err.message))
  }
  return pool
}

const query = async (sql, values = []) => (await getPool().query(sql, values)).rows

// Runs fn(query) in one transaction: either everything is saved or nothing is
const transaction = async fn => {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await fn(async (sql, values = []) => (await client.query(sql, values)).rows)
    await client.query('COMMIT')
    client.release()
    return result
  } catch (err) {
    await client.query('ROLLBACK').then(() => client.release(), rollbackErr => client.release(rollbackErr))
    throw err
  }
}

module.exports = { query, transaction }
