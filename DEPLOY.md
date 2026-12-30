# Deploy HOPEUP live

Two pieces go online: the **platform** (Academy + Bug Hunter — needs a persistent
Node server) and the **marketing website** (static). Pick one path.

## Option A — Render (easiest, recommended)
1. Push this repo to GitHub (done: `github.com/ABM356/HopeUp`).
2. On [render.com](https://render.com): **New → Blueprint**, point it at this repo.
   `deploy/render.yaml` creates two services: `hopeup-platform` (Docker web service
   with a 1 GB persistent disk at `/app/data`) and `hopeup-website` (static site).
3. After the first deploy, set env vars on `hopeup-platform`:
   - `BASE_URL` = your Render URL (e.g. `https://hopeup-platform.onrender.com`)
   - `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO` (for payments/payouts), `DISCORD_URL`
   `HOPEUP_SECRET` is generated automatically.
4. You now have a live URL. Accounts, certificates, programs and payouts persist on the disk.

## Option B — Fly.io
```bash
fly launch --copy-config --dockerfile deploy/Dockerfile   # uses deploy/fly.toml
fly volumes create hopeup_data --size 1
fly secrets set HOPEUP_SECRET=$(openssl rand -hex 24) STRIPE_SECRET_KEY=sk_live_... STRIPE_PRICE_PRO=price_...
fly deploy
```

## Option C — Your own VPS (full control, your domain)
```bash
# on the server
git clone https://github.com/ABM356/HopeUp && cd HopeUp
docker build -f deploy/Dockerfile -t hopeup-platform .
docker run -d --restart=unless-stopped -p 8090:8090 \
  -v /srv/hopeup-data:/app/data \
  -e BASE_URL=https://app.hopeup.example.com \
  -e HOPEUP_SECRET=$(openssl rand -hex 24) \
  --name hopeup hopeup-platform
# serve website + HTTPS with Caddy (edit domains in deploy/Caddyfile first)
cp deploy/Caddyfile /etc/caddy/Caddyfile && systemctl reload caddy
```
Caddy gets automatic HTTPS and reverse-proxies `app.yourdomain` → the platform,
and serves `yourdomain` → the marketing site.

## Option D — Marketing site only, on Vercel/Netlify
The `website/` folder is static — drag-and-drop it, or point Vercel at the repo with
output dir `website`. The AI chat and recon pane fall back gracefully; connect them to
a running platform/Ollama for full function.

## Payments go live
1. Create a Stripe account; get `sk_live_…` and a recurring **Price** for Pro.
2. Enable **Stripe Connect** (Express) for hunter payouts.
3. Set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO`; add a webhook to `/api/stripe-webhook`
   and verify its signature (`STRIPE_WEBHOOK_SECRET`) before taking real money.

## Scale note
The store is a JSON file (great to start, backed by the disk). For many users, move to
Postgres — the data model (users, certs, programs, submissions, posts) maps directly to tables.
