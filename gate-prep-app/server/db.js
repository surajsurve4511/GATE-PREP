const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dns').setDefaultResultOrder('ipv4first');

const pool = new Pool({
  ...(process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } }
    : {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'gate',
        port: Number(process.env.DB_PORT || 5432),
      }),
  max: 10,
});

const toPgPlaceholders = (sql) => {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
};

module.exports = {
  async query(sql, params = []) {
    const text = toPgPlaceholders(sql);
    const result = await pool.query(text, params);

    if (/^\s*(insert|update|delete)/i.test(sql)) {
      return [{ insertId: result.rows[0]?.id || null, affectedRows: result.rowCount }, result.rows];
    }

    return [result.rows, result.fields || []];
  },
  async end() {
    await pool.end();
  },
};
