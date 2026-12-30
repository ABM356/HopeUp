# HOPEUP website

The marketing + sales + knowledge-hub site for HOPEUP, with an **integrated private AI
assistant**. Fully self-hostable — your data and your AI stay on your infrastructure.

## Structure
```
website/
├── index.html        # landing: hero, platform, tracks, engagements, pricing, resources, contact
├── css/style.css     # enterprise dark theme (responsive)
├── js/app.js         # interactions + AI chat widget (graceful offline demo mode)
└── server/ai-proxy.js# Node server: serves the site AND proxies chat to your private Ollama
```

## Run it (static preview — AI in demo mode)
Any static server works:
```bash
cd website && python3 -m http.server 8088   # http://localhost:8088
```

## Run it WITH live AI (recommended)
Needs Node 18+ and a running Ollama (`hopeup ai` / the docker-compose stack):
```bash
cd website/server
OLLAMA_URL=http://localhost:11434 MODEL=llama3.1:8b node ai-proxy.js
# http://localhost:8088  — the "Ask the AI" widget now answers from your model
```
The widget POSTs to `/api/chat`; the proxy forwards to Ollama and returns the reply.
Point it elsewhere by setting `window.HOPEUP_AI_ENDPOINT` before `app.js` loads.

## Before launch (placeholders to replace)
- **Stats** in the hero are illustrative — set real numbers.
- **Pricing** amounts are placeholders — set your own.
- **Contact / demo form** is front-end only — wire it to your CRM or an email endpoint.
- Testimonials are intentionally omitted — add only real, attributable ones.

## Deploy
It's static + one tiny Node service. Host the static files on any CDN/Nginx and run
`ai-proxy.js` (or your own backend) behind it for the AI route. Works on a VPS, a
container, or alongside the HOPEUP stack.

## Honest guardrail
The assistant's system prompt restricts it to **authorized** security work and refuses
unauthorized access (including third-party cameras/devices) and malware creation. Keep
that guard in place — it's what makes HOPEUP sellable to real organizations.
