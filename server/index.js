import 'dotenv/config';
import express from 'express'; import cors from 'cors'; import multer from 'multer';
import mysql from 'mysql2/promise'; import jwt from 'jsonwebtoken';
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { sniff, validEmail, cleanName } from './validate.js';

const E = process.env, __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = +E.PORT || 5000, MAX_MB = +E.MAX_FILE_MB || 5, MAX_FILES = +E.MAX_FILES || 5;
const DB = E.DB_NAME || 'visitor_slideshow', SECRET = E.JWT_SECRET || 'dev-secret';
const AUTO = E.APPROVAL_REQUIRED === 'true' ? 'pending' : 'approved';
const UP = path.join(__dirname, 'uploads'); fs.mkdirSync(UP, { recursive: true });

const cfg = { host: E.DB_HOST || 'localhost', user: E.DB_USER || 'root', password: E.DB_PASSWORD || '' };
const boot = await mysql.createConnection(cfg);
await boot.query(`CREATE DATABASE IF NOT EXISTS \`${DB}\` CHARACTER SET utf8mb4`); await boot.end();
const db = mysql.createPool({ ...cfg, database: DB, connectionLimit: 10 });
for (const q of fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8').split(';').map(s => s.trim()).filter(s => s && !/^(CREATE DATABASE|USE)/i.test(s.replace(/^--.*\n/, '')) )) await db.query(q.replace(/^--.*\n/, ''));

const app = express();
app.use(cors()); app.use(express.json());
app.use('/uploads', express.static(UP, { setHeaders: r => r.setHeader('X-Content-Type-Options', 'nosniff') }));

// simple per-IP rate limit: 20 uploads / 10 min
const hits = new Map();
const limiter = (req, res, next) => {
  const now = Date.now(), a = (hits.get(req.ip) || []).filter(t => now - t < 6e5);
  if (a.length >= 20) return res.status(429).json({ error: 'Too many uploads. Please wait a few minutes.' });
  a.push(now); hits.set(req.ip, a); next();
};
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_MB * 1048576, files: MAX_FILES } }).array('photos', MAX_FILES);
const url = f => `/uploads/${f}`;

app.get('/api/config', (_, res) => res.json({ maxMb: MAX_MB, maxFiles: MAX_FILES, approval: AUTO === 'pending' }));

// returning visitor lookup (by email) so the form can greet them
app.post('/api/visitor/lookup', async (req, res) => {
  const [[v]] = await db.query('SELECT name,visits FROM visitors WHERE email=?', [String(req.body.email || '').toLowerCase().trim()]);
  res.json(v ? { returning: true, ...v } : { returning: false });
});

app.post('/api/upload', limiter, (req, res) => upload(req, res, async err => {
  if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? `Each photo must be under ${MAX_MB} MB.` : err.code === 'LIMIT_FILE_COUNT' ? `You can upload up to ${MAX_FILES} photos at a time.` : 'Upload failed.' });
  const name = cleanName(req.body.name), email = String(req.body.email || '').toLowerCase().trim();
  if (!name) return res.status(400).json({ error: 'Please enter your name.' });
  if (!validEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (req.body.consent !== 'true') return res.status(400).json({ error: 'Please agree to the display consent to continue.' });
  if (!req.files?.length) return res.status(400).json({ error: 'Choose at least one photo.' });
  const checked = req.files.map(f => ({ f, ext: sniff(f.buffer) }));
  const bad = checked.find(c => !c.ext);
  if (bad) return res.status(400).json({ error: `"${bad.f.originalname}" is not a valid JPG, PNG or WebP image.` });
  const saved = [];
  try {
    // upsert is atomic, so simultaneous uploads from the same visitor can't create duplicates
    await db.query('INSERT INTO visitors(name,email) VALUES(?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),visits=visits+1,last_visit=NOW()', [name, email]);
    const [[v]] = await db.query('SELECT id,visits FROM visitors WHERE email=?', [email]);
    for (const { f, ext } of checked) {
      const fn = `${crypto.randomUUID()}.${ext}`; // random name: no collisions, no path tricks
      await fs.promises.writeFile(path.join(UP, fn), f.buffer); saved.push(fn);
      await db.query('INSERT INTO photos(visitor_id,filename,status,consent_at) VALUES(?,?,?,NOW())', [v.id, fn, AUTO]);
    }
    res.json({ ok: true, count: saved.length, returning: v.visits > 1, pending: AUTO === 'pending' });
  } catch (e) { saved.forEach(fn => fs.unlink(path.join(UP, fn), () => {})); console.error(e); res.status(500).json({ error: 'Something went wrong on our side. Please try again.' }); }
}));

// Display feed. First call (no ?after) returns state; later calls return `fresh` uploads with the visitor's earlier photos.
app.get('/api/slideshow', async (req, res) => {
  const [[{ s }]] = await db.query("SELECT v s FROM settings WHERE k='slide_seconds'");
  const [all] = await db.query("SELECT p.id,p.filename,v.name FROM photos p JOIN visitors v ON v.id=p.visitor_id WHERE p.status='approved' ORDER BY p.id DESC LIMIT 200");
  const [[{ m }]] = await db.query("SELECT COALESCE(MAX(id),0) m FROM photos");
  const out = { seconds: +s, maxId: m, all: all.map(p => ({ id: p.id, url: url(p.filename), name: p.name })), fresh: [] };
  if (req.query.after !== undefined && req.query.after !== '') {
    const after = +req.query.after;
    const [nw] = await db.query("SELECT p.id,p.filename,p.visitor_id,v.name FROM photos p JOIN visitors v ON v.id=p.visitor_id WHERE p.status='approved' AND p.id>? ORDER BY p.id", [after]);
    for (const p of nw) {
      const [prev] = await db.query("SELECT id,filename FROM photos WHERE visitor_id=? AND status='approved' AND id<=? ORDER BY id DESC LIMIT 6", [p.visitor_id, after]);
      out.fresh.push({ id: p.id, url: url(p.filename), name: p.name, previous: prev.map(x => ({ id: x.id, url: url(x.filename) })) });
    }
  }
  res.json(out);
});

// ---- admin ----
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === (E.ADMIN_USER || 'admin') && password === (E.ADMIN_PASSWORD || 'admin123')) return res.json({ token: jwt.sign({ admin: true }, SECRET, { expiresIn: '8h' }) });
  res.status(401).json({ error: 'Wrong username or password.' });
});
const auth = (req, res, next) => { try { jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET); next(); } catch { res.status(401).json({ error: 'Please sign in again.' }); } };
app.get('/api/admin/overview', auth, async (_, res) => {
  const [[st]] = await db.query("SELECT (SELECT COUNT(*) FROM visitors) visitors,(SELECT COUNT(*) FROM visitors WHERE visits>1) returning_visitors,COUNT(*) photos,SUM(status='pending') pending,SUM(status='hidden') hidden FROM photos");
  const [photos] = await db.query('SELECT p.id,p.filename,p.status,p.created_at,v.name,v.email FROM photos p JOIN visitors v ON v.id=p.visitor_id ORDER BY p.id DESC LIMIT 300');
  const [visitors] = await db.query('SELECT v.id,v.name,v.email,v.visits,v.last_visit,(SELECT COUNT(*) FROM photos WHERE visitor_id=v.id) photos FROM visitors v ORDER BY v.last_visit DESC');
  const [[{ s }]] = await db.query("SELECT v s FROM settings WHERE k='slide_seconds'");
  res.json({ stats: st, photos: photos.map(p => ({ ...p, url: url(p.filename) })), visitors, seconds: +s });
});
app.patch('/api/admin/photos/:id', auth, async (req, res) => { if (!['approved', 'hidden', 'pending'].includes(req.body.status)) return res.sendStatus(400); await db.query('UPDATE photos SET status=? WHERE id=?', [req.body.status, req.params.id]); res.json({ ok: true }); });
const rmFiles = rows => rows.forEach(r => fs.unlink(path.join(UP, r.filename), () => {}));
app.delete('/api/admin/photos/:id', auth, async (req, res) => { const [r] = await db.query('SELECT filename FROM photos WHERE id=?', [req.params.id]); await db.query('DELETE FROM photos WHERE id=?', [req.params.id]); rmFiles(r); res.json({ ok: true }); });
app.delete('/api/admin/visitors/:id', auth, async (req, res) => { const [r] = await db.query('SELECT filename FROM photos WHERE visitor_id=?', [req.params.id]); await db.query('DELETE FROM visitors WHERE id=?', [req.params.id]); rmFiles(r); res.json({ ok: true }); }); // erase a visitor + all photos on request
app.put('/api/admin/settings', auth, async (req, res) => { const s = Math.min(60, Math.max(2, +req.body.seconds || 8)); await db.query("UPDATE settings SET v=? WHERE k='slide_seconds'", [s]); res.json({ seconds: s }); });

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}  (database: ${DB})`));
