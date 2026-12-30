/* HOPEUP Learn-to-Earn platform — self-contained Node server (built-ins only).
 * Accounts, course catalog (from ../education), progress, XP, and verifiable
 * certificates. JSON file persistence. For production: swap the store for a real
 * DB, put it behind HTTPS, and add rate-limiting/CSRF (notes in README).
 *
 * Run:  node server.js        (http://localhost:8090)
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 8090;
const ROOT = __dirname;
const PUB = path.join(ROOT, 'public');
// course content: env override, else sibling ../education, else bundled ./education
function resolveEdu() {
  for (const c of [process.env.EDU_DIR, path.join(ROOT, '..', 'education'), path.join(ROOT, 'education')]) {
    try { if (c && fs.existsSync(path.join(c, 'curriculum.json'))) return c; } catch {}
  }
  return path.join(ROOT, '..', 'education');
}
const EDU = resolveEdu();
const DB_FILE = process.env.DB_FILE || path.join(ROOT, 'data', 'db.json');
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const SECURE = BASE_URL.startsWith('https://');            // https deploy → Secure cookies
// A strong secret is mandatory in production; refuse the default over https.
const SECRET = process.env.HOPEUP_SECRET || (SECURE ? null : 'dev-only-insecure-secret');
if (!SECRET) { console.error('FATAL: set HOPEUP_SECRET to a long random value for https deployments.'); process.exit(1); }
const COOKIE = `HttpOnly; Path=/; SameSite=Lax; Max-Age=604800${SECURE ? '; Secure' : ''}`;
// Payments (Stripe) — set these in the environment to enable real checkout.
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY || '';
const PRICE_PRO = process.env.STRIPE_PRICE_PRO || '';         // a Stripe Price ID
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const PLATFORM_FEE_BPS = parseInt(process.env.HOPEUP_FEE_BPS || '1000', 10); // 10% marketplace fee
const DISCORD_URL = process.env.DISCORD_URL || 'https://discord.gg/your-invite';

// ---------- durable store: Supabase (secure RPC) with local-file fallback ----------
// Data lives in an RLS-locked table reachable only through secret-gated SQL functions,
// so the public anon key alone cannot read or write it. Falls back to a local file.
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY = process.env.SUPABASE_ANON_KEY || '';
const DB_SECRET = process.env.HOPEUP_DB_SECRET || '';
const SB_ENABLED = !!(SB_URL && SB_KEY && DB_SECRET);
async function sbRPC(fn, args) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(`${fn} ${r.status} ${txt.slice(0, 160)}`);
  return txt ? JSON.parse(txt) : null;
}
function loadFile() { try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return {}; } }
async function loadDB() {
  if (SB_ENABLED) {
    try { const d = await sbRPC('hopeup_load', { p_secret: DB_SECRET }); if (d && typeof d === 'object') return d; }
    catch (e) { console.error('[store] Supabase load failed, using local file:', e.message); }
  }
  return loadFile();
}
let _saveTimer = null, _dirty = false;
function saveDB(db) {
  try { fs.mkdirSync(path.dirname(DB_FILE), { recursive: true }); fs.writeFileSync(DB_FILE, JSON.stringify(db)); } catch {}
  if (SB_ENABLED) { _dirty = true; if (!_saveTimer) _saveTimer = setTimeout(flushDB, 800); }
}
async function flushDB() {
  _saveTimer = null; if (!_dirty) return; _dirty = false;
  try { await sbRPC('hopeup_save', { p_secret: DB_SECRET, p_data: DB }); }
  catch (e) { console.error('[store] Supabase save failed, will retry:', e.message); _dirty = true; if (!_saveTimer) _saveTimer = setTimeout(flushDB, 4000); }
}
let DB = {};
function ensureCollections() {
  for (const k of ['users', 'certs', 'programs', 'submissions']) if (!DB[k]) DB[k] = {};
  for (const k of ['posts', 'sessions', 'media', 'events']) if (!Array.isArray(DB[k])) DB[k] = [];
  if (!DB.meta || typeof DB.meta !== 'object') DB.meta = {};
  if (!DB.meta.lessonVideos || typeof DB.meta.lessonVideos !== 'object') DB.meta.lessonVideos = {};
}
// Security-event log for the SOC dashboard (ring buffer, never stores secrets)
const SEV_RANK = { info: 0, low: 1, medium: 2, high: 3, critical: 4 };
function logEvent(type, message, severity, mitre) {
  if (!Array.isArray(DB.events)) DB.events = [];
  DB.events.unshift({ id: id('E'), at: new Date().toISOString(), type, message: String(message).slice(0, 200), severity: SEV_RANK[severity] != null ? severity : 'info', mitre: mitre || '' });
  DB.events = DB.events.slice(0, 400);
}
function maskIp(ip) { const p = String(ip || '').split('.'); return p.length === 4 ? `${p[0]}.${p[1]}.x.x` : 'host'; }

// ---------- auth helpers ----------
function hashPw(pw, salt = crypto.randomBytes(16).toString('hex')) {
  const h = crypto.scryptSync(pw, salt, 64).toString('hex'); return `${salt}:${h}`;
}
function checkPw(pw, stored) { try { const [salt, h] = String(stored).split(':'); if (!salt || !h) return false; const a = Buffer.from(h, 'hex'); const b = Buffer.from(crypto.scryptSync(pw, salt, 64).toString('hex'), 'hex'); return a.length === b.length && crypto.timingSafeEqual(a, b); } catch { return false; } }
function sign(data) { return crypto.createHmac('sha256', SECRET).update(data).digest('hex'); }
function makeToken(email) { const body = Buffer.from(JSON.stringify({ email, t: Date.now() })).toString('base64url'); return `${body}.${sign(body)}`; }
function readToken(tok) { if (!tok) return null; const [body, sig] = tok.split('.'); if (!body || sig !== sign(body)) return null; try { return JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; } }
function userFromReq(req) { const c = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('hopeup=')); const t = readToken(c && c.slice(7)); return t && Object.prototype.hasOwnProperty.call(DB.users, t.email) ? t.email : null; }
// Accept only well-formed emails — also blocks prototype-polluting keys (__proto__, constructor).
const EMAIL_RE = /^[^\s@"']{1,64}@[^\s@"']{1,255}\.[a-z]{2,}$/i;
function validEmail(e) { return typeof e === 'string' && EMAIL_RE.test(e) && !['__proto__', 'constructor', 'prototype'].includes(e.toLowerCase()); }
function hasUser(key) { return Object.prototype.hasOwnProperty.call(DB.users, key); }
const ADMIN_EMAILS = (process.env.HOPEUP_ADMINS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
function isAdmin(email) { return !!email && (ADMIN_EMAILS.includes(email) || (DB.meta && DB.meta.adminEmail === email)); }
// Turn a YouTube/Vimeo/.mp4 link into a safe embeddable URL (or '' if unsupported)
function normalizeVideo(u) {
  u = String(u || '').trim(); if (!/^https?:\/\//i.test(u)) return '';
  let m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/);
  if (m) return 'https://www.youtube.com/embed/' + m[1];
  m = u.match(/vimeo\.com\/(?:video\/)?(\d{5,})/);
  if (m) return 'https://player.vimeo.com/video/' + m[1];
  if (/^https:\/\/[^\s"'<>]+\.mp4(\?[^\s"'<>]*)?$/i.test(u)) return u;
  return '';
}

// ---------- course catalog from ../education ----------
function readTitle(dir) {
  try { const r = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'); const m = r.match(/^#\s*(.+)/m); return m ? m[1].replace(/^Track\s*[—-]\s*/i, '').replace(/^Module \d+\s*[—-]\s*/i, '').trim() : path.basename(dir); } catch { return path.basename(dir); }
}
function readLevel(dir) {
  try { const r = fs.readFileSync(path.join(dir, 'README.md'), 'utf8'); const m = r.match(/Level:\s*(beginner|intermediate|advanced)/i); return m ? m[1].toLowerCase() : null; } catch { return null; }
}
function curriculum() {
  for (const f of [path.join(ROOT, 'curriculum.json'), path.join(EDU, 'curriculum.json')]) {
    try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch {}
  }
  return { levels: [], paths: [] };
}
function catalog() {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'catalog.json'), 'utf8')); } catch {}
  const tracks = [];
  let dirs = []; try { dirs = fs.readdirSync(EDU, { withFileTypes: true }).filter(d => d.isDirectory()); } catch {}
  for (const d of dirs) {
    if (d.name === 'cheatsheets') continue;
    const tdir = path.join(EDU, d.name);
    const mods = fs.readdirSync(tdir, { withFileTypes: true }).filter(x => x.isDirectory())
      .map(x => ({ id: `${d.name}/${x.name}`, title: readTitle(path.join(tdir, x.name)), level: readLevel(path.join(tdir, x.name)) }));
    tracks.push({ id: d.name, title: readTitle(tdir), modules: mods });
  }
  return tracks.filter(t => t.modules.length);
}
let CATALOG = catalog();
function loadJSON(name, fallback) { for (const f of [path.join(ROOT, name), path.join(EDU, '..', 'platform', name)]) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch {} } return fallback; }
const CONTENT = loadJSON('content.json', {});
const RESOURCES = loadJSON('resources.json', { cheatsheets: {}, links: [] });
const SCHEDULE = loadJSON('schedule.json', []);

// ---------- AI tutor: lightweight retrieval over course content + cheatsheets ----------
// No external API — answers are grounded in the bundled material, so it works offline/free.
const STOP = new Set('the a an of to in for and or is are how do i can you what with on at my your it this that use using get set run from into be as'.split(' '));
function tokens(s) { return String(s).toLowerCase().match(/[a-z0-9+#.]{2,}/g) || []; }
const TUTOR = (() => {
  const secs = [];
  const add = (title, body, source) => { if (body && body.trim()) secs.push({ title, body: body.trim(), source, terms: tokens(title + ' ' + body) }); };
  // cheatsheets split by "## heading" so answers are focused
  for (const [name, md] of Object.entries(RESOURCES.cheatsheets || {})) {
    const parts = String(md).split(/\n(?=##\s)/);
    for (const part of parts) { const h = (part.match(/^#+\s*(.+)/) || [, name])[1]; add(`${name} — ${h}`, part, `Resources · ${name}`); }
  }
  // module lessons
  for (const [mid, c] of Object.entries(CONTENT || {})) add(`Lesson ${mid}`, (c.readme || '') + '\n' + (c.lab || ''), `Lesson · ${mid}`);
  return secs;
})();
function tutorAnswer(q) {
  const qt = tokens(q).filter(t => !STOP.has(t));
  if (!qt.length) return { answer: "Ask me about any step — recon, scanning, exploitation, privilege escalation, Active Directory, reporting… e.g. “how do I crack an NTLM hash?”", sources: [] };
  const scored = TUTOR.map(s => {
    const set = new Set(s.terms); let score = 0;
    for (const t of qt) { if (set.has(t)) score += 1; if (s.title.toLowerCase().includes(t)) score += 2; }
    return { s, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 2);
  if (!scored.length) return { answer: "I couldn't find that in the course material yet. Try the Resources cheatsheets, or rephrase — e.g. “privilege escalation on Linux”, “SMB enumeration”, “write a report”.", sources: [] };
  const top = scored[0].s;
  const body = top.body.length > 1400 ? top.body.slice(0, 1400) + '\n…' : top.body;
  return { answer: body, sources: scored.map(x => x.s.source), title: top.title };
}

// ---------- XP / level ----------
const XP_PER_MODULE = 100;
function levelFor(xp) { return Math.floor(Math.sqrt(xp / 100)) + 1; }

// ---------- certificates ----------
function uniqueHandle(base) {
  let h = String(base).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'hunter';
  const taken = new Set(Object.values(DB.users).map(u => u.handle));
  if (!taken.has(h)) return h;
  let i = 2; while (taken.has(h + i)) i++; return h + i;
}
function userByHandle(h) { return Object.values(DB.users).find(u => (u.handle || '') === h); }
function hunterStats(email) {
  const W = { low: 1, medium: 3, high: 7, critical: 12 };
  let accepted = 0, earned = 0, rep = 0;
  for (const s of Object.values(DB.submissions)) {
    if (s.hunter === email && ['accepted', 'resolved', 'paid'].includes(s.status)) {
      accepted++; earned += s.reward || 0; rep += (W[s.severity] || 1);
    }
  }
  return { accepted, earned, rep };
}
function issueCert(email, trackId) {
  const u = DB.users[email];
  const existing = Object.values(DB.certs).find(c => c.email === email && c.trackId === trackId);
  if (existing) return existing;
  const code = 'HU-' + crypto.randomBytes(5).toString('hex').toUpperCase();
  const track = CATALOG.find(t => t.id === trackId);
  const cert = { code, email, name: u.name, trackId, trackTitle: track ? track.title : trackId, issued: new Date().toISOString() };
  DB.certs[code] = cert; saveDB(DB); return cert;
}
function maybeCert(email, trackId) {
  const u = DB.users[email]; const track = CATALOG.find(t => t.id === trackId); if (!track) return null;
  const done = track.modules.every(m => u.progress.includes(m.id));
  return done ? issueCert(email, trackId) : null;
}

// ---------- http helpers ----------
function json(res, code, obj, extra = {}) { res.writeHead(code, { 'Content-Type': 'application/json', ...extra }); res.end(JSON.stringify(obj)); }
function rawBody(req) { return new Promise(r => { let b = ''; req.on('data', c => { b += c; if (b.length > 1e6) req.destroy(); }); req.on('end', () => r(b)); }); }
function body(req) { return new Promise(r => { let b = ''; req.on('data', c => { b += c; if (b.length > 1e5) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(b || '{}')); } catch { r({}); } }); }); }
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

// ---------- Stripe (REST via fetch; no SDK) ----------
function stripeForm(obj, prefix = '') {
  // encode nested object as application/x-www-form-urlencoded (Stripe style)
  const parts = [];
  for (const k in obj) {
    const key = prefix ? `${prefix}[${k}]` : k;
    const v = obj[k];
    if (v && typeof v === 'object') parts.push(stripeForm(v, key));
    else parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`);
  }
  return parts.join('&');
}
async function stripe(endpoint, data) {
  const r = await fetch('https://api.stripe.com/v1/' + endpoint, {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + STRIPE_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: stripeForm(data)
  });
  return r.json();
}
const id = (pre) => pre + '-' + crypto.randomBytes(5).toString('hex');

// ---------- server ----------
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'self'",
};
// simple in-memory rate limiter (per IP+bucket)
const RL = new Map();
function rateLimit(ip, bucket, max, windowMs) {
  const k = ip + '|' + bucket; const now = Date.now();
  const e = RL.get(k) || { n: 0, reset: now + windowMs };
  if (now > e.reset) { e.n = 0; e.reset = now + windowMs; }
  e.n++; RL.set(k, e);
  return e.n <= max;
}
const server = http.createServer(async (req, res) => {
  const _wh = res.writeHead.bind(res);
  res.writeHead = (code, headers = {}) => _wh(code, { ...SEC_HEADERS, ...headers });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'ip';
  const url = new URL(req.url, BASE_URL);
  const p = url.pathname;

  // ---- API ----
  if (p === '/api/register' && req.method === 'POST') {
    if (!rateLimit(ip, 'register', 5, 600000)) return json(res, 429, { error: 'Too many attempts. Try again later.' });
    const { name, email, password } = await body(req);
    if (!name || !validEmail(email) || !password || String(password).length < 8) return json(res, 400, { error: 'Name, a valid email, and an 8+ character password are required.' });
    const key = email.toLowerCase();
    if (hasUser(key)) return json(res, 409, { error: 'An account with that email already exists.' });
    DB.users[key] = { name, email: key, handle: uniqueHandle(name || key), pw: hashPw(password), progress: [], xp: 0, notes: {}, joined: new Date().toISOString(), plan: 'student' };
    // first account to register becomes the platform owner/admin (unless an admin env list is set)
    if (!DB.meta.adminEmail && !ADMIN_EMAILS.length) DB.meta.adminEmail = key;
    logEvent('account.created', `New account registered from ${maskIp(ip)}`, 'info');
    saveDB(DB);
    return json(res, 200, { ok: true }, { 'Set-Cookie': `hopeup=${makeToken(key)}; ${COOKIE}` });
  }
  if (p === '/api/login' && req.method === 'POST') {
    if (!rateLimit(ip, 'login', 10, 600000)) { logEvent('auth.bruteforce', `Login rate-limit tripped from ${maskIp(ip)} — possible brute force`, 'high', 'T1110'); return json(res, 429, { error: 'Too many attempts. Try again later.' }); }
    const { email, password } = await body(req); const key = (email || '').toLowerCase();
    const u = hasUser(key) ? DB.users[key] : null;
    if (!u || typeof password !== 'string' || !checkPw(password, u.pw)) { logEvent('auth.failed', `Failed login for "${String(email || '').slice(0, 40)}" from ${maskIp(ip)}`, 'medium', 'T1110'); return json(res, 401, { error: 'Invalid email or password.' }); }
    logEvent('auth.success', `Successful login from ${maskIp(ip)}`, 'info', 'T1078');
    return json(res, 200, { ok: true }, { 'Set-Cookie': `hopeup=${makeToken(key)}; ${COOKIE}` });
  }
  if (p === '/api/logout') { return json(res, 200, { ok: true }, { 'Set-Cookie': `hopeup=; HttpOnly; Path=/; Max-Age=0${SECURE ? '; Secure' : ''}` }); }

  if (p === '/api/me') {
    const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
    const u = DB.users[email];
    const certs = Object.values(DB.certs).filter(c => c.email === email);
    if (!u.handle) { u.handle = uniqueHandle(u.name || u.email); saveDB(DB); }
    return json(res, 200, { name: u.name, email: u.email, handle: u.handle, xp: u.xp, level: levelFor(u.xp), plan: u.plan, progress: u.progress, certs, admin: isAdmin(email) });
  }
  if (p === '/healthz') return json(res, 200, { ok: true, service: 'hopeup-platform', users: Object.keys(DB.users).length });
  if (p === '/api/catalog') return json(res, 200, { tracks: CATALOG });
  if (p === '/api/module') { const mid = url.searchParams.get('id') || ''; const c = CONTENT[mid] || { readme: '', lab: '' }; return json(res, 200, { ...c, video: DB.meta.lessonVideos[mid] || '' }); }
  if (p === '/api/lesson-video') {
    const email = userFromReq(req);
    if (req.method === 'POST') {
      if (!isAdmin(email)) return json(res, 403, { error: 'admins only' });
      const b = await body(req); const mid = String(b.id || '');
      const v = normalizeVideo(b.url || '');
      if (b.url && !v) return json(res, 400, { error: 'Use a YouTube or Vimeo link, or a direct .mp4 URL.' });
      if (v) DB.meta.lessonVideos[mid] = v; else delete DB.meta.lessonVideos[mid];
      saveDB(DB); return json(res, 200, { ok: true, video: v });
    }
    return json(res, 200, { video: DB.meta.lessonVideos[url.searchParams.get('id') || ''] || '' });
  }
  if (p === '/api/media') {           // shared video & document library (link-based)
    const email = userFromReq(req);
    if (req.method === 'POST') {
      if (!email) return json(res, 401, { error: 'not logged in' });
      if (!rateLimit(ip, 'media', 30, 600000)) return json(res, 429, { error: 'Slow down a little.' });
      const b = await body(req);
      const kind = b.kind === 'doc' ? 'doc' : 'video';
      const link = String(b.url || '').trim();
      if (!/^https?:\/\//i.test(link)) return json(res, 400, { error: 'A valid https link is required.' });
      const m = { id: id('M'), kind, title: String(b.title || '').slice(0, 140) || link, url: link.slice(0, 600),
        embed: kind === 'video' ? normalizeVideo(link) : '', track: String(b.track || '').slice(0, 40),
        by: DB.users[email].name, owner: email, at: new Date().toISOString() };
      DB.media.unshift(m); DB.media = DB.media.slice(0, 500); saveDB(DB);
      return json(res, 200, { ok: true, item: m });
    }
    if (req.method === 'DELETE') {
      if (!email) return json(res, 401, { error: 'not logged in' });
      const mid = url.searchParams.get('id'); const m = DB.media.find(x => x.id === mid);
      if (!m) return json(res, 404, { error: 'not found' });
      if (m.owner !== email && !isAdmin(email)) return json(res, 403, { error: 'not yours' });
      DB.media = DB.media.filter(x => x.id !== mid); saveDB(DB); return json(res, 200, { ok: true });
    }
    return json(res, 200, { items: DB.media.map(m => ({ ...m, mine: email && m.owner === email })) });
  }
  if (p === '/api/soc/feed') {
    if (!userFromReq(req)) return json(res, 401, { error: 'not logged in' });
    const ev = DB.events.slice(0, 120);
    const counts = ev.reduce((a, e) => (a[e.severity] = (a[e.severity] || 0) + 1, a), {});
    return json(res, 200, { events: ev, counts, total: ev.length });
  }
  if (p === '/api/resources') return json(res, 200, RESOURCES);
  if (p === '/api/tutor' && req.method === 'POST') {
    if (!rateLimit(ip, 'tutor', 40, 600000)) return json(res, 429, { error: 'Slow down a little.' });
    const { q } = await body(req);
    return json(res, 200, tutorAnswer(String(q || '').slice(0, 500)));
  }
  if (p === '/api/notes') {
    const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
    const u = DB.users[email]; if (!u.notes) u.notes = {};
    if (req.method === 'POST') {
      const b = await body(req); const mid = String(b.id || '').slice(0, 120);
      if (!mid) return json(res, 400, { error: 'module id required' });
      u.notes[mid] = String(b.text || '').slice(0, 20000); saveDB(DB);
      return json(res, 200, { ok: true });
    }
    const mid = url.searchParams.get('id') || '';
    return json(res, 200, { text: u.notes[mid] || '' });
  }
  if (p === '/api/schedule') {
    if (req.method === 'POST') {           // any logged-in member can add a live session
      const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
      if (!rateLimit(ip, 'sched', 20, 600000)) return json(res, 429, { error: 'Slow down a little.' });
      const b = await body(req); if (!b.title || !b.date) return json(res, 400, { error: 'title and date required' });
      const s = { id: id('S'), title: String(b.title).slice(0, 120), date: String(b.date).slice(0, 10), time: String(b.time || '').slice(0, 20),
        track: String(b.track || '').slice(0, 40), host: DB.users[email].name, link: /^https?:\/\//.test(b.link || '') ? String(b.link).slice(0, 300) : '', owner: email };
      DB.sessions.unshift(s); DB.sessions = DB.sessions.slice(0, 500); saveDB(DB);
      return json(res, 200, { ok: true, session: s });
    }
    if (req.method === 'DELETE') {         // owner or admin can remove
      const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
      const sid = url.searchParams.get('id'); const s = DB.sessions.find(x => x.id === sid);
      if (!s) return json(res, 404, { error: 'not found' });
      if (s.owner !== email && !isAdmin(email)) return json(res, 403, { error: 'not yours' });
      DB.sessions = DB.sessions.filter(x => x.id !== sid); saveDB(DB);
      return json(res, 200, { ok: true });
    }
    const email = userFromReq(req);
    const weekly = SCHEDULE.map(s => ({ ...s, kind: 'weekly' }));
    const custom = DB.sessions.map(s => ({ ...s, kind: 'event', mine: email && s.owner === email }));
    return json(res, 200, { sessions: weekly, events: custom, discord: DISCORD_URL && !DISCORD_URL.includes('your-invite') ? DISCORD_URL : '' });
  }
  if (p === '/api/admin/stats') {
    const email = userFromReq(req); if (!isAdmin(email)) return json(res, 403, { error: 'admins only' });
    const users = Object.values(DB.users), subs = Object.values(DB.submissions), progs = Object.values(DB.programs);
    const paid = subs.filter(s => s.payout);
    const totalPaid = paid.reduce((a, s) => a + (s.payout?.net || 0), 0) / 100;
    const totalFees = paid.reduce((a, s) => a + (s.payout?.fee || 0), 0) / 100;
    const sevCount = subs.reduce((a, s) => (a[s.severity] = (a[s.severity] || 0) + 1, a), {});
    const planCount = users.reduce((a, u) => (a[u.plan] = (a[u.plan] || 0) + 1, a), {});
    return json(res, 200, {
      counts: { users: users.length, certs: Object.keys(DB.certs).length, programs: progs.length, submissions: subs.length, posts: DB.posts.length, sessions: DB.sessions.length },
      revenue: { payouts: totalPaid, fees: totalFees, pro: planCount.pro || 0 },
      plans: planCount, severities: sevCount,
      recentUsers: users.slice(-8).reverse().map(u => ({ name: u.name, handle: u.handle, plan: u.plan, xp: u.xp, joined: u.joined })),
      recentSubs: subs.slice(-8).reverse().map(s => ({ title: s.title, severity: s.severity, status: s.status, program: s.programTitle, reward: s.reward })),
      recentPosts: DB.posts.slice(0, 8).map(p => ({ author: p.author, text: p.text.slice(0, 100), at: p.at })),
      topHunters: (() => { const W = { low: 1, medium: 3, high: 7, critical: 12 }; const by = {};
        for (const s of subs) { if (!['accepted', 'resolved', 'paid'].includes(s.status)) continue; const u = DB.users[s.hunter]; if (!u) continue;
          by[s.hunter] = by[s.hunter] || { name: u.name, rep: 0, earned: 0 }; by[s.hunter].rep += W[s.severity] || 1; by[s.hunter].earned += s.reward || 0; }
        return Object.values(by).sort((a, b) => b.rep - a.rep).slice(0, 8); })(),
    });
  }
  if (p === '/api/curriculum') return json(res, 200, curriculum());

  if (p === '/api/complete' && req.method === 'POST') {
    const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
    const { moduleId } = await body(req); const u = DB.users[email];
    const valid = CATALOG.some(t => t.modules.some(m => m.id === moduleId));
    if (!valid) return json(res, 400, { error: 'unknown module' });
    if (!u.progress.includes(moduleId)) { u.progress.push(moduleId); u.xp += XP_PER_MODULE; saveDB(DB); }
    const trackId = moduleId.split('/')[0];
    const cert = maybeCert(email, trackId);
    return json(res, 200, { ok: true, xp: u.xp, level: levelFor(u.xp), cert });
  }

  if (p === '/api/verify') {
    const code = (url.searchParams.get('code') || '').toUpperCase();
    const c = DB.certs[code];
    return json(res, 200, c ? { valid: true, name: c.name, track: c.trackTitle, issued: c.issued, code } : { valid: false });
  }

  // ---- payments (Stripe) ----
  if (p === '/api/checkout' && req.method === 'POST') {
    const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
    if (!STRIPE_KEY || !PRICE_PRO) return json(res, 503, { error: 'Payments not configured. Set STRIPE_SECRET_KEY and STRIPE_PRICE_PRO.' });
    const s = await stripe('checkout/sessions', {
      mode: 'subscription', success_url: `${BASE_URL}/?upgraded=1`, cancel_url: `${BASE_URL}/`,
      customer_email: email, 'line_items': { 0: { price: PRICE_PRO, quantity: 1 } },
      'metadata': { email, purpose: 'pro' }
    });
    if (s.error) return json(res, 502, { error: s.error.message });
    return json(res, 200, { url: s.url });
  }
  if (p === '/api/stripe-webhook' && req.method === 'POST') {
    const raw = await rawBody(req);
    // verify Stripe signature when a webhook secret is configured
    if (STRIPE_WEBHOOK_SECRET) {
      const sig = req.headers['stripe-signature'] || '';
      const parts = Object.fromEntries(sig.split(',').map(kv => kv.split('=')));
      const expected = crypto.createHmac('sha256', STRIPE_WEBHOOK_SECRET).update(`${parts.t}.${raw}`).digest('hex');
      const ok = parts.v1 && parts.v1.length === expected.length &&
        crypto.timingSafeEqual(Buffer.from(parts.v1), Buffer.from(expected)) &&
        Math.abs(Date.now() / 1000 - Number(parts.t)) < 300;   // 5-min tolerance
      if (!ok) return json(res, 400, { error: 'invalid signature' });
    }
    let evt = {}; try { evt = JSON.parse(raw); } catch {}
    if (evt.type === 'checkout.session.completed') {
      const em = evt.data?.object?.metadata?.email;
      if (em && DB.users[em]) { DB.users[em].plan = 'pro'; saveDB(DB); }
    }
    return json(res, 200, { received: true });
  }

  // ---- HOPEUP Bug Hunter marketplace ----
  if (p === '/api/programs') {
    if (req.method === 'POST') {
      const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
      const b = await body(req);
      if (!b.title || !b.scope) return json(res, 400, { error: 'title and scope required' });
      const visibility = b.visibility === 'private' ? 'private' : 'public';
      const invited = (b.invited || '').split(/[\s,;]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
      const prog = { id: id('PRG'), owner: email, company: b.company || DB.users[email].name,
        title: b.title, scope: b.scope, rewardMin: +b.rewardMin || 0, rewardMax: +b.rewardMax || 0,
        visibility, invited, status: 'open', created: new Date().toISOString() };
      DB.programs[prog.id] = prog; saveDB(DB);
      return json(res, 200, { ok: true, program: prog });
    }
    // list: public programs + private ones you own or are invited to
    const email = userFromReq(req);
    const visible = Object.values(DB.programs).filter(p => p.status === 'open' &&
      (p.visibility !== 'private' || (email && (p.owner === email || (p.invited || []).includes(email)))));
    return json(res, 200, { programs: visible });
  }
  if (p === '/api/invite' && req.method === 'POST') {   // owner invites hunters to a private program
    const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
    const b = await body(req); const prog = DB.programs[b.programId];
    if (!prog || prog.owner !== email) return json(res, 403, { error: 'not your program' });
    const add = (b.emails || '').split(/[\s,;]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
    prog.invited = Array.from(new Set([...(prog.invited || []), ...add])); saveDB(DB);
    return json(res, 200, { ok: true, invited: prog.invited });
  }
  if (p === '/api/submit' && req.method === 'POST') {
    const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
    const b = await body(req);
    const prog = DB.programs[b.programId]; if (!prog) return json(res, 400, { error: 'unknown program' });
    if (prog.visibility === 'private' && prog.owner !== email && !(prog.invited || []).includes(email))
      return json(res, 403, { error: 'this is a private program — you are not invited' });
    if (!b.title || !b.writeup) return json(res, 400, { error: 'title and writeup required' });
    const sub = { id: id('SUB'), programId: prog.id, programTitle: prog.title, hunter: email,
      title: b.title, severity: b.severity || 'medium', writeup: b.writeup,
      status: 'triaging', reward: 0, created: new Date().toISOString() };
    DB.submissions[sub.id] = sub; saveDB(DB);
    logEvent('report.submitted', `New ${sub.severity} report "${sub.title.slice(0, 50)}" on ${prog.title.slice(0, 40)}`, sub.severity === 'critical' ? 'critical' : sub.severity === 'high' ? 'high' : 'medium');
    return json(res, 200, { ok: true, submission: sub });
  }
  if (p === '/api/my-submissions') {
    const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
    const mine = Object.values(DB.submissions).filter(s => s.hunter === email);
    const incoming = Object.values(DB.submissions).filter(s => DB.programs[s.programId]?.owner === email);
    return json(res, 200, { mine, incoming });
  }
  if (p === '/api/triage' && req.method === 'POST') {
    const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
    const b = await body(req); const sub = DB.submissions[b.id];
    if (!sub || DB.programs[sub.programId]?.owner !== email) return json(res, 403, { error: 'not your program' });
    const states = ['triaging', 'duplicate', 'accepted', 'rejected', 'resolved'];
    if (states.includes(b.decision)) {
      sub.status = b.decision;
      if (b.decision === 'accepted') sub.reward = +b.reward || 0;
      if (['rejected', 'duplicate'].includes(b.decision)) sub.reward = 0;
      sub.feeBps = PLATFORM_FEE_BPS;
      saveDB(DB);
    }
    return json(res, 200, { ok: true, submission: sub });
  }
  // ---- Stripe Connect: hunter onboarding + payout ----
  if (p === '/api/connect/onboard' && req.method === 'POST') {
    const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
    if (!STRIPE_KEY) return json(res, 503, { error: 'Payouts not configured (set STRIPE_SECRET_KEY).' });
    const u = DB.users[email];
    if (!u.connectId) {
      const acct = await stripe('accounts', { type: 'express', email, 'capabilities': { transfers: { requested: 'true' } } });
      if (acct.error) return json(res, 502, { error: acct.error.message });
      u.connectId = acct.id; saveDB(DB);
    }
    const link = await stripe('account_links', { account: u.connectId,
      refresh_url: `${BASE_URL}/?connect=retry`, return_url: `${BASE_URL}/?connect=done`, type: 'account_onboarding' });
    if (link.error) return json(res, 502, { error: link.error.message });
    return json(res, 200, { url: link.url });
  }
  if (p === '/api/payout' && req.method === 'POST') {
    const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
    const b = await body(req); const sub = DB.submissions[b.id];
    if (!sub || DB.programs[sub.programId]?.owner !== email) return json(res, 403, { error: 'not your program' });
    if (sub.status !== 'accepted' && sub.status !== 'resolved') return json(res, 400, { error: 'accept the report first' });
    const hunter = DB.users[sub.hunter];
    const gross = Math.round((sub.reward || 0) * 100);
    const fee = Math.round(gross * PLATFORM_FEE_BPS / 10000);
    const net = gross - fee;
    if (!STRIPE_KEY) { // record intent so the flow is testable without keys
      sub.status = 'paid'; sub.payout = { gross, fee, net, note: 'Stripe not configured — recorded only' }; saveDB(DB);
      return json(res, 200, { ok: true, simulated: true, submission: sub });
    }
    if (!hunter.connectId) return json(res, 400, { error: 'hunter has not connected a payout account yet' });
    const tr = await stripe('transfers', { amount: net, currency: 'usd', destination: hunter.connectId,
      'metadata': { submission: sub.id, program: sub.programId } });
    if (tr.error) return json(res, 502, { error: tr.error.message });
    sub.status = 'paid'; sub.payout = { gross, fee, net, transfer: tr.id }; saveDB(DB);
    return json(res, 200, { ok: true, submission: sub });
  }
  // ---- hunter reputation / leaderboard ----
  if (p === '/api/leaderboard') {
    const W = { low: 1, medium: 3, high: 7, critical: 12 };
    const by = {};
    for (const s of Object.values(DB.submissions)) {
      if (!['accepted', 'resolved', 'paid'].includes(s.status)) continue;
      const u = DB.users[s.hunter]; if (!u) continue;
      const k = s.hunter; by[k] = by[k] || { name: u.name, accepted: 0, earned: 0, rep: 0 };
      by[k].accepted++; by[k].earned += s.reward || 0; by[k].rep += (W[s.severity] || 1);
    }
    const board = Object.values(by).sort((a, b) => b.rep - a.rep || b.earned - a.earned).slice(0, 50);
    return json(res, 200, { board });
  }

  // ---- community discussion board ----
  if (p === '/api/posts') {
    if (req.method === 'POST') {
      const email = userFromReq(req); if (!email) return json(res, 401, { error: 'not logged in' });
      if (!rateLimit(ip, 'post', 20, 600000)) return json(res, 429, { error: 'Slow down a little.' });
      const b = await body(req); if (!b.text) return json(res, 400, { error: 'text required' });
      DB.posts.unshift({ id: id('P'), author: DB.users[email].name, text: String(b.text).slice(0, 2000), at: new Date().toISOString() });
      DB.posts = DB.posts.slice(0, 500); saveDB(DB);
      return json(res, 200, { ok: true });
    }
    return json(res, 200, { posts: DB.posts.slice(0, 100), discord: DISCORD_URL });
  }

  // ---- public skill profile + embeddable badge (learn + earn, shareable) ----
  if (p.startsWith('/u/')) {
    const u = userByHandle(decodeURIComponent(p.split('/')[2] || ''));
    res.writeHead(u ? 200 : 404, { 'Content-Type': 'text/html' });
    return res.end(u ? profileHTML(u) : '<h1>Profile not found</h1>');
  }
  if (p.startsWith('/badge/')) {
    const h = decodeURIComponent(p.split('/')[2].replace(/\.svg$/, ''));
    const u = userByHandle(h);
    res.writeHead(u ? 200 : 404, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'max-age=300' });
    return res.end(u ? badgeSVG(u) : '<svg xmlns="http://www.w3.org/2000/svg"/>');
  }

  // ---- certificate render (server-side, printable) ----
  if (p.startsWith('/cert/')) {
    const code = p.split('/')[2].toUpperCase(); const c = DB.certs[code];
    res.writeHead(c ? 200 : 404, { 'Content-Type': 'text/html' });
    return res.end(c ? certHTML(c) : '<h1>Certificate not found</h1>');
  }

  // ---- marketing site (folded in at /site) ----
  if (p === '/site') { res.writeHead(302, { Location: '/site/' }); return res.end(); }
  if (p === '/site/') { return fs.readFile(path.join(PUB, 'site', 'index.html'), (e, b) => { if (e) { res.writeHead(404); res.end('not found'); } else { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(b); } }); }
  // ---- static ----
  let f = p === '/' ? '/index.html' : p;
  const file = path.join(PUB, path.normalize(f));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(file, (err, buf) => {
    if (err) { // SPA fallback
      fs.readFile(path.join(PUB, 'index.html'), (e2, idx) => { if (e2) { res.writeHead(404); res.end('not found'); } else { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(idx); } });
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(buf);
  });
});

function esc(s) { return String(s || '').replace(/[<>&"]/g, m => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[m])); }
function badgeSVG(u) {
  const st = hunterStats(u.email); const lvl = levelFor(u.xp);
  const label = `HOPEUP · Lv ${lvl} · ${st.rep} rep`;
  const w = 20 + label.length * 7.3;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="28" role="img">
  <rect rx="6" width="${w}" height="28" fill="#06101f" stroke="#00E5A0"/>
  <circle cx="16" cy="14" r="5" fill="#00E5A0"/>
  <text x="30" y="18" font-family="Verdana,sans-serif" font-size="12" fill="#E6F1FF">${esc(label)}</text></svg>`;
}
function profileHTML(u) {
  const certs = Object.values(DB.certs).filter(c => c.email === u.email);
  const st = hunterStats(u.email); const lvl = levelFor(u.xp);
  const badge = `${BASE_URL}/badge/${u.handle}.svg`;
  const purl = `${BASE_URL}/u/${u.handle}`;
  const certCards = certs.length ? certs.map(c => `<a class="c" href="/cert/${c.code}" target="_blank"><b>${esc(c.trackTitle)}</b><span>${c.code}</span></a>`).join('') : '<p class="muted">No certificates yet.</p>';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(u.name)} · HOPEUP profile</title>
<meta property="og:title" content="${esc(u.name)} — verified on HOPEUP">
<meta property="og:image" content="${badge}">
<style>
  body{margin:0;background:#06101f;color:#E6F1FF;font-family:'Space Grotesk',system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;padding:24px}
  .card{width:720px;max-width:94vw;background:#0b1b30;border:1px solid #11314a;border-radius:18px;padding:34px;box-shadow:0 30px 80px #0008}
  .top{display:flex;align-items:center;gap:18px;border-bottom:1px solid #11314a;padding-bottom:20px}
  .av{width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#00E5A0,#1ff0c0);display:grid;place-items:center;color:#06101f;font-size:28px;font-weight:800}
  h1{margin:0;font-size:26px} .muted{color:#8aa3bd}
  .stats{display:flex;gap:28px;margin:22px 0}
  .stat b{display:block;font-size:26px;color:#00E5A0} .stat span{color:#8aa3bd;font-size:13px}
  .certs{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px}
  .c{display:flex;justify-content:space-between;background:#06101f;border:1px solid #11314a;border-radius:11px;padding:12px 14px;text-decoration:none;color:#E6F1FF}
  .c span{color:#8aa3bd;font-family:monospace;font-size:12px}
  .embed{margin-top:22px;background:#06101f;border:1px solid #11314a;border-radius:11px;padding:12px 14px;font-family:monospace;font-size:12px;color:#8aa3bd;word-break:break-all}
  .seal{margin-left:auto;background:#13342a;color:#00E5A0;border:1px solid #00E5A0;border-radius:999px;padding:6px 14px;font-weight:700;font-size:13px}
</style></head><body>
<div class="card">
  <div class="top"><div class="av">${esc((u.name||'H')[0].toUpperCase())}</div>
    <div><h1>${esc(u.name)}</h1><div class="muted">@${esc(u.handle)} · HOPEUP member</div></div>
    <span class="seal">✓ VERIFIED</span></div>
  <div class="stats">
    <div class="stat"><b>Lv ${lvl}</b><span>${u.xp} XP</span></div>
    <div class="stat"><b>${certs.length}</b><span>certificates</span></div>
    <div class="stat"><b>${st.rep}</b><span>hunter rep</span></div>
    <div class="stat"><b>${st.accepted}</b><span>bugs accepted</span></div>
  </div>
  <h3>Certificates</h3><div class="certs">${certCards}</div>
  <img src="${badge}" alt="HOPEUP badge" style="margin-top:22px">
  <div class="embed">&lt;a href="${purl}"&gt;&lt;img src="${badge}"&gt;&lt;/a&gt;</div>
</div></body></html>`;
}
function certHTML(c) {
  const date = new Date(c.issued).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const verify = `${BASE_URL}/verify.html?code=${c.code}`;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>HOPEUP Certificate — ${esc(c.name)}</title>
<style>
  @page{size:landscape}
  body{margin:0;background:#06101f;font-family:'Space Grotesk',Georgia,serif;color:#E6F1FF;display:grid;place-items:center;min-height:100vh}
  .cert{width:1000px;max-width:94vw;aspect-ratio:1.414/1;background:
    radial-gradient(700px 300px at 50% 0,rgba(0,229,160,.1),transparent),
    linear-gradient(160deg,#0a1a2f,#06101f);border:2px solid rgba(0,229,160,.4);
    border-radius:14px;padding:56px 64px;box-sizing:border-box;position:relative;box-shadow:0 30px 90px rgba(0,0,0,.6)}
  .cert::before{content:"";position:absolute;inset:14px;border:1px solid rgba(255,255,255,.1);border-radius:8px;pointer-events:none}
  .top{display:flex;justify-content:space-between;align-items:center}
  .brand{font-weight:800;font-size:30px;letter-spacing:3px;color:#00E5A0}.brand span{color:#7af}
  .seal{width:72px;height:72px;border-radius:50%;background:conic-gradient(#00E5A0,#1ff0c0,#7af,#00E5A0);display:grid;place-items:center;color:#042;font-weight:800;font-size:12px;text-align:center}
  h1{font-size:22px;letter-spacing:6px;color:#8aa3bd;font-weight:500;margin:46px 0 6px;text-transform:uppercase}
  .name{font-size:54px;font-weight:700;margin:10px 0;color:#fff}
  .for{color:#8aa3bd;margin:18px 0 4px}
  .track{font-size:26px;color:#00E5A0;font-weight:600}
  .foot{position:absolute;bottom:52px;left:64px;right:64px;display:flex;justify-content:space-between;align-items:flex-end;font-size:13px;color:#8aa3bd}
  .code{font-family:'JetBrains Mono',monospace;color:#7af}
  .sig{border-top:1px solid #ffffff33;padding-top:6px;min-width:220px;text-align:center}
</style></head><body>
  <div class="cert">
    <div class="top"><img src="/logo.svg" alt="HOPEUP" style="height:54px"><div class="seal">VERIFIED</div></div>
    <h1>Certificate of Completion</h1>
    <div class="for">This certifies that</div>
    <div class="name">${esc(c.name)}</div>
    <div class="for">has successfully completed the track</div>
    <div class="track">${esc(c.trackTitle)}</div>
    <div class="foot">
      <div>Issued ${date}<br><span class="code">${c.code}</span><br>Verify: ${verify}</div>
      <div class="sig">HOPEUP Security &amp; Learning OS</div>
    </div>
  </div>
</body></html>`;
}
(async () => {
  DB = await loadDB();
  ensureCollections();
  server.listen(PORT, () => console.log(`HOPEUP Learn-to-Earn on ${BASE_URL}  (${CATALOG.length} tracks) · store: ${SB_ENABLED ? 'Supabase (durable)' : 'local file'}`));
  // persist last state on shutdown so a redeploy/restart never loses data
  const bye = async () => { try { if (SB_ENABLED && _dirty) await flushDB(); } catch {} process.exit(0); };
  process.on('SIGTERM', bye); process.on('SIGINT', bye);
})();
