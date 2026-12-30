# HOPEUP hardening & anonymity

HOPEUP is for authorized security work; it should itself be run securely.

## Operator hygiene
- Work from a dedicated VM/box; snapshot before malware analysis.
- Keep engagement data encrypted at rest; never store client data longer than needed.
- Rotate credentials; use a password manager; enable disk encryption (LUKS/FileVault/BitLocker).

## Network privacy (research)
HOPEUP ships Tor + VPN tooling (`hopeup anon`):
```bash
hopeup anon status            # current public IP + Tor state
hopeup anon run <cmd>         # route a command through Tor
hopeup anon vpn config.ovpn   # connect a VPN
sudo macchanger -r wlan0      # randomize MAC (your own device)
```
Use these for legitimate privacy and authorized research — not to evade accountability.

## Platform / web hardening (before real users)
- Terminate TLS at a reverse proxy (Caddy/Nginx); force HTTPS + HSTS.
- Set a strong `HOPEUP_SECRET`; verify Stripe webhook signatures.
- Add rate-limiting on auth endpoints; email verification; password reset.
- Move the platform's JSON store to Postgres; take backups.
- Run `hopeup scan` on your own code before shipping.

## Updates
```bash
hopeup update                 # system packages + HOPEUP CLI/content
git pull                      # platform/website code
docker compose pull && docker compose up -d
```
