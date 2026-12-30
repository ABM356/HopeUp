# HOPEUP — first run

Get the whole platform running on your own machine in a few minutes. Works on
**Linux, macOS, and Windows** (Docker Desktop).

## 1. Prerequisites
- [Docker](https://docs.docker.com/get-docker/) (Desktop on Mac/Windows, Engine on Linux)
- ~10 GB free disk, 8 GB+ RAM (more for bigger AI models)

## 2. Get the code
```bash
git clone https://github.com/ABM356/HopeUp
cd HopeUp
```

## 3. Start everything
```bash
./start.sh          # Linux/macOS
# Windows (PowerShell): copy .env.example .env ; docker compose up -d
```
This launches: the marketing **website**, the **Academy/Bug-Hunter platform**,
**AI Studio** (chat/voice), local **AI (Ollama)**, and **VS Code**.

| Service | URL |
|---------|-----|
| Website (marketing + recon) | http://localhost:8088 |
| Academy / Bug Hunter | http://localhost:8090 |
| AI Studio (chat/voice) | http://localhost:3000 |
| VS Code | http://localhost:8080 |

## 4. Pull an AI model (first time)
```bash
docker compose exec ollama ollama pull llama3.1:8b
```
Now the AI chat on the site and in AI Studio answers from your private model.

## 5. Optional config (`.env`)
- **Payments:** add `STRIPE_SECRET_KEY` + `STRIPE_PRICE_PRO` to enable Pro upgrades and Bug-Hunter payouts.
- **Community:** set `DISCORD_URL` to your server invite.
- **Security:** set a long random `HOPEUP_SECRET`.

## 6. The security workbench (Kali tools)
The full offensive toolset is a separate, heavier image:
```bash
docker compose -f docker/docker-compose.yml up -d
docker compose -f docker/docker-compose.yml exec hopeup zsh
```
Or build the installable **ISO**: `sudo ./iso/build.sh` (on a Kali/Debian host).

## Stop / logs
```bash
docker compose down            # stop
docker compose logs -f         # watch logs
```
