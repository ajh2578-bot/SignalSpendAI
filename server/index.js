require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { Configuration, PlaidApi, PlaidEnvironments } = require('plaid');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const {
  initDb,
  createUser,
  getUserByEmail,
  getUserById,
  storeAccessTokenForUser,
  getAccessTokenForUser,
  getAllPlaidItems,
  upsertTransactions,
  getTransactionsForUser,
} = require('./db');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Basic rate limiting to mitigate brute force and abuse
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use('/auth', authLimiter);
app.use('/exchange_public_token', authLimiter);
app.use('/fetch_transactions', authLimiter);

// Health check endpoint
app.get('/', (req, res) => res.json({ message: 'SignalSpend Server is running', version: '1.0.0' }));

// Simple error log file
const LOG_DIR = path.join(__dirname, 'logs');
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR);
const ERR_LOG = path.join(LOG_DIR, 'errors.log');

function logError(tag, err) {
  try {
    const entry = `[${new Date().toISOString()}] ${tag}: ${String(err)}\n`;
    fs.appendFileSync(ERR_LOG, entry, 'utf8');
  } catch (e) {
    console.error('failed to write error log', e);
  }
}

const PLAID_CLIENT_ID = process.env.PLAID_CLIENT_ID;
const PLAID_SECRET = process.env.PLAID_SECRET;
const PLAID_ENV = process.env.PLAID_ENV || 'sandbox';

const configuration = new Configuration({
  basePath: PlaidEnvironments[PLAID_ENV],
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': PLAID_CLIENT_ID,
      'PLAID-SECRET': PLAID_SECRET,
    },
  },
});

const client = new PlaidApi(configuration);

const MASTER_KEY = process.env.MASTER_KEY || '';
const SERVER_API_KEY = process.env.SERVER_API_KEY || '';
const JWT_SECRET = process.env.JWT_SECRET || 'dev_jwt_secret_change_me';

function encrypt(text) {
  if (!MASTER_KEY) throw new Error('MASTER_KEY not configured');
  const key = crypto.createHash('sha256').update(String(MASTER_KEY)).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

function decrypt(b64) {
  if (!MASTER_KEY) throw new Error('MASTER_KEY not configured');
  const data = Buffer.from(b64, 'base64');
  const iv = data.slice(0, 12);
  const tag = data.slice(12, 28);
  const encrypted = data.slice(28);
  const key = crypto.createHash('sha256').update(String(MASTER_KEY)).digest();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}

app.post('/create_link_token', async (req, res) => {
  try {
    // allow creating link token for authenticated users
    const user = req.user || null;
    const client_user_id = user ? user.id : `${Date.now()}`;
    const response = await client.linkTokenCreate({
      client_name: 'SignalSpend',
      language: 'en',
      country_codes: ['US'],
      user: { client_user_id },
      products: ['transactions'],
    });
    return res.json(response.data);
  } catch (err) {
    console.error(err);
    logError('create_link_token', err);
    return res.status(500).json({ error: 'link_token_error', details: String(err) });
  }
});

// Authentication middleware
function authMiddleware(req, res, next) {
  const auth = req.headers['authorization'] || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'missing_token' });
  const token = auth.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { id: payload.id, email: payload.email };
    return next();
  } catch (e) {
    return res.status(401).json({ error: 'invalid_token' });
  }
}

app.post('/exchange_public_token', authMiddleware, async (req, res) => {
  const { public_token } = req.body;
  if (!public_token) return res.status(400).json({ error: 'missing_public_token' });
  try {
    const exchange = await client.itemPublicTokenExchange({ public_token });
    const access_token = exchange.data.access_token;
    const item_id = exchange.data.item_id;

    // store encrypted access token for authenticated user
    const userId = req.user.id;
    await storeAccessTokenForUser(userId, encrypt(access_token), item_id);

    // Return minimal response (do NOT return access_token in production)
    return res.json({ item_id, stored: true });
  } catch (err) {
    console.error(err);
    logError('exchange_public_token', err);
    return res.status(500).json({ error: 'exchange_error', details: String(err) });
  }
});

// Fetch transactions for a given user_id using stored access token
app.post('/fetch_transactions', authMiddleware, async (req, res) => {
  const { start_date, end_date } = req.body;
  const user_id = req.user.id;

  const tokenEntry = await getAccessTokenForUser(user_id);
  if (!tokenEntry) return res.status(404).json({ error: 'no_access_token_for_user' });

  try {
    const s = start_date || new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const e = end_date || new Date().toISOString().slice(0, 10);
    const accessToken = decrypt(tokenEntry.access_token_enc);
    const resp = await client.transactionsGet({ access_token: accessToken, start_date: s, end_date: e });
    // Persist transactions server-side for faster future syncs
    const txs = resp.data.transactions || [];
    const inserted = await upsertTransactions(user_id, txs);
    return res.json({ transactions_count: txs.length, stored: inserted });
  } catch (err) {
    console.error('transactions fetch error', err);
    logError('fetch_transactions', err);
    return res.status(500).json({ error: 'transactions_error', details: String(err) });
  }
});

// Manual trigger to return stored transactions for client (fast)
app.post('/stored_transactions', authMiddleware, async (req, res) => {
  const { limit } = req.body;
  const user_id = req.user.id;
  try {
    const rows = await getTransactionsForUser(user_id, limit || 500);
    return res.json({ count: rows.length, transactions: rows });
  } catch (e) {
    console.error(e);
    logError('stored_transactions', e);
    return res.status(500).json({ error: 'internal_error' });
  }
});

// Auth endpoints
app.post('/auth/register', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email_and_password_required' });
  try {
    const existing = await getUserByEmail(email);
    if (existing) return res.status(409).json({ error: 'user_exists' });
    const hash = await bcrypt.hash(password, 10);
    const user = await createUser(email, hash);
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
    return res.json({ token });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'internal_error' });
  }
});

app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email_and_password_required' });
  try {
    const user = await getUserByEmail(email);
    if (!user) return res.status(404).json({ error: 'user_not_found' });
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'invalid_credentials' });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
    return res.json({ token });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'internal_error' });
  }
});

// Optional background sync: fetch transactions periodically for all stored users
setInterval(async () => {
  try {
    const items = await getAllPlaidItems();
    for (const entry of items) {
      try {
        if (!entry) continue;
        const at = decrypt(entry.access_token_enc);
        const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().slice(0, 10);
        const until = new Date().toISOString().slice(0, 10);
        const resp = await client.transactionsGet({ access_token: at, start_date: since, end_date: until });
        const txs = resp.data.transactions || [];
        await upsertTransactions(entry.user_id, txs);
      } catch (e) {
        // log and continue
        console.warn('background sync user failed', entry.user_id, String(e).slice(0,200));
      }
    }
  } catch (err) {
    console.error('background sync error', err);
    logError('background_sync', err);
  }
}, 1000 * 60 * 60); // hourly

const PORT = process.env.PORT || 8000;
initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`SignalSpend server listening on ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to initialize database', err);
    process.exit(1);
  });
