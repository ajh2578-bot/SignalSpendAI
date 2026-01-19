const crypto = require('crypto');
const { Pool } = require('pg');

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is required to start the server');
}

const isProd = process.env.NODE_ENV === 'production';
const useSsl = process.env.DATABASE_SSL === 'true' || isProd;

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS plaid_items (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      access_token_enc TEXT NOT NULL,
      item_id TEXT,
      stored_at BIGINT
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      account_id TEXT,
      amount NUMERIC,
      iso_currency_code TEXT,
      merchant_name TEXT,
      name TEXT,
      date TEXT,
      raw_json JSONB,
      fetched_at BIGINT
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_transactions_user_date
    ON transactions(user_id, date);
  `);
}

async function createUser(email, passwordHash) {
  const id = `user_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  await pool.query(
    'INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3)',
    [id, email, passwordHash]
  );
  return { id, email };
}

async function getUserByEmail(email) {
  const res = await pool.query('SELECT id, email, password_hash FROM users WHERE email = $1 LIMIT 1', [email]);
  return res.rows[0] || null;
}

async function getUserById(id) {
  const res = await pool.query('SELECT id, email, password_hash FROM users WHERE id = $1 LIMIT 1', [id]);
  return res.rows[0] || null;
}

async function storeAccessTokenForUser(userId, accessTokenEnc, itemId) {
  const storedAt = Date.now();
  await pool.query(
    `
    INSERT INTO plaid_items (user_id, access_token_enc, item_id, stored_at)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (user_id)
    DO UPDATE SET access_token_enc = EXCLUDED.access_token_enc,
                  item_id = EXCLUDED.item_id,
                  stored_at = EXCLUDED.stored_at
    `,
    [userId, accessTokenEnc, itemId || null, storedAt]
  );
}

async function getAccessTokenForUser(userId) {
  const res = await pool.query(
    'SELECT user_id, access_token_enc, item_id FROM plaid_items WHERE user_id = $1 LIMIT 1',
    [userId]
  );
  return res.rows[0] || null;
}

async function getAllPlaidItems() {
  const res = await pool.query('SELECT user_id, access_token_enc, item_id FROM plaid_items');
  return res.rows || [];
}

async function upsertTransactions(userId, transactions) {
  const now = Math.floor(Date.now() / 1000);
  let count = 0;

  for (const tx of transactions || []) {
    const id = tx.transaction_id || `${tx.account_id}_${tx.date}_${tx.amount}_${crypto.randomBytes(4).toString('hex')}`;
    await pool.query(
      `
      INSERT INTO transactions (
        id, user_id, account_id, amount, iso_currency_code,
        merchant_name, name, date, raw_json, fetched_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (id)
      DO UPDATE SET
        user_id = EXCLUDED.user_id,
        account_id = EXCLUDED.account_id,
        amount = EXCLUDED.amount,
        iso_currency_code = EXCLUDED.iso_currency_code,
        merchant_name = EXCLUDED.merchant_name,
        name = EXCLUDED.name,
        date = EXCLUDED.date,
        raw_json = EXCLUDED.raw_json,
        fetched_at = EXCLUDED.fetched_at
      `,
      [
        id,
        userId,
        tx.account_id || null,
        tx.amount || 0,
        tx.iso_currency_code || tx.currency || null,
        tx.merchant_name || null,
        tx.name || null,
        tx.date || null,
        JSON.stringify(tx || {}),
        now,
      ]
    );
    count++;
  }

  return count;
}

async function getTransactionsForUser(userId, limit = 500) {
  const res = await pool.query(
    `
    SELECT id, account_id, amount, iso_currency_code, merchant_name, name, date
    FROM transactions
    WHERE user_id = $1
    ORDER BY date DESC
    LIMIT $2
    `,
    [userId, limit]
  );
  return res.rows || [];
}

module.exports = {
  initDb,
  createUser,
  getUserByEmail,
  getUserById,
  storeAccessTokenForUser,
  getAccessTokenForUser,
  getAllPlaidItems,
  upsertTransactions,
  getTransactionsForUser,
};
