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
