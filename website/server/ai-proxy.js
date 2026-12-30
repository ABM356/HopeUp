/* HOPEUP AI proxy — a tiny Node server that serves the website AND forwards
 * chat to your PRIVATE Ollama instance. No data leaves your infrastructure.
 *
 * Run:  OLLAMA_URL=http://localhost:11434 MODEL=llama3.1:8b node ai-proxy.js
 * Then open http://localhost:8088
 *
 * Only Node's built-ins are used — no npm install required.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8088;
const OLLAMA = process.env.OLLAMA_URL || 'http://localhost:11434';
const MODEL = process.env.MODEL || 'llama3.1:8b';
const ROOT = path.join(__dirname, '..');            // serve the website/ folder
const TYPES = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript',
                '.svg':'image/svg+xml', '.json':'application/json' };

const server = http.createServer(async (req, res) => {
  // --- AI chat endpoint ---
  if (req.method === 'POST' && req.url === '/api/chat') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 1e5) req.destroy(); });
    req.on('end', async () => {
      try {
        const { system, message } = JSON.parse(body || '{}');
        const prompt = `${system || ''}\n\nUser: ${message}\nAssistant:`;
        const r = await fetch(`${OLLAMA}/api/generate`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: MODEL, prompt, stream: false })
        });
        const data = await r.json();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ reply: (data.response || '').trim() }));
      } catch (e) {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'AI backend unavailable: ' + e.message }));
      }
    });
    return;
  }
  // --- recon endpoint: server-side fetch + header/tech analysis (authorized use) ---
  if (req.method === 'POST' && req.url === '/api/recon') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 1e4) req.destroy(); });
    req.on('end', async () => {
      try {
        let { url } = JSON.parse(body || '{}');
        if (!/^https?:\/\//.test(url)) url = 'https://' + url;
        const u = new URL(url);
        const r = await fetch(url, { redirect: 'follow' });
        const h = {}; r.headers.forEach((v, k) => h[k] = v);
        const wanted = ['content-security-policy','strict-transport-security','x-frame-options',
          'x-content-type-options','referrer-policy','permissions-policy'];
        const missing = wanted.filter(k => !(k in h));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          url, host: u.hostname, status: r.status, https: u.protocol === 'https:',
          server: h['server'] || null, poweredBy: h['x-powered-by'] || null,
          headers: h, missingSecurityHeaders: missing
        }));
      } catch (e) {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  // --- static file server for the website ---
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(buf);
  });
});
server.listen(PORT, () => console.log(`HOPEUP site + AI on http://localhost:${PORT} (model: ${MODEL} via ${OLLAMA})`));
