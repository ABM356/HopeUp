# HOPEUP Academy — learn-to-earn platform

A self-hostable web app where students learn by doing and **earn verifiable
certificates**. Self-contained Node server (built-ins only — no `npm install`),
JSON persistence, themed to HOPEUP.

## Run
```bash
cd platform
HOPEUP_SECRET=$(openssl rand -hex 16) BASE_URL=http://localhost:8090 node server.js
# http://localhost:8090
```

## What it does
- **Accounts** — register/login, scrypt-hashed passwords, signed HttpOnly session cookie.
- **Course catalog** — read live from `../education` (every track & module auto-appears).
- **Progress & XP** — mark modules complete, earn 100 XP each, level up (√ curve).
- **Certificates (both verification methods you asked for):**
  - a **unique code** (`HU-XXXXXXXXXX`) with a public **/verify.html** page, and
  - a **beautiful printable certificate** at `/cert/<code>` (save as PDF from the browser).
  Issued automatically when every module in a track is complete.
- **Verify** — anyone can confirm a certificate at `/verify.html?code=...` (no login).

## API
`POST /api/register` · `POST /api/login` · `GET /api/logout` · `GET /api/me`
`GET /api/catalog` · `POST /api/complete {moduleId}` · `GET /api/verify?code=`
`GET /cert/<code>` (printable) · `GET /verify.html`

## Tiers & payments
Plans (student / pro / enterprise) are stored per user. Wire checkout to your payment
provider on the upgrade action, then set `user.plan`. (Left as an integration point so
you choose the processor.)

## Production hardening (before real users)
- Swap the JSON store for Postgres/SQLite; add migrations.
- Put it behind HTTPS (reverse proxy); set a strong `HOPEUP_SECRET`.
- Add rate-limiting on auth, email verification, password reset, and CSRF tokens.
- Consider cryptographically **signing** certificates (the code is verifiable now; a
  signature makes the PDF itself tamper-evident).
