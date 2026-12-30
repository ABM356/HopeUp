# HOPEUP

**A Kali-derived security & learning operating system for authorized offensive security, defensive research, malware *analysis*, red-team labs, and hands-on education.**

> HOPEUP is for authorized penetration testing, bug bounty programs you are enrolled in, CTFs, your own lab networks, and security education. Using these tools against systems you don't own or lack written permission to test is illegal in most jurisdictions. You own that responsibility.

---



## 🔴 Live

**Academy + Bug Hunter is deployed:** https://ft7td8djfhrp.ample.run

Hardened for public use: HTTPS, security headers (CSP, X-Frame-Options, …), Secure
cookies, auth rate-limiting, XSS-escaped output, scrypt password hashing, and a strong
server secret.

## Run the whole platform (one command)

```bash
git clone https://github.com/ABM356/HopeUp && cd HopeUp
./start.sh
```
Brings up the website, the Academy + Bug-Hunter platform, AI Studio, local AI, and VS Code.
Full walkthrough: [FIRST-RUN.md](FIRST-RUN.md). Go live: [DEPLOY.md](DEPLOY.md). Security notes: [docs/hardening.md](docs/hardening.md).

## What HOPEUP is

HOPEUP is not written from scratch — that would take years and buy you nothing. It is a **reproducible customization of Kali Linux**: a defined set of packages, theming, local AI, a dev environment, and an education layer, all built from version-controlled config so anyone can rebuild the exact same image.

Two delivery formats, one source of truth:

| Format | Use it for | Build from |
|--------|-----------|------------|
| **Docker image** | Fast start, cloud, CI, headless pentest box | `docker/` |
| **Live ISO** | Full installable OS, VM, bare metal, bootable USB | `iso/` |

## What's inside

- **Offensive toolset** — the full Kali metapackages: wireless (aircrack-ng, wifite, hcxtools, kismet), network (nmap, netexec, responder, bettercap), web & bug bounty (burpsuite, ffuf, sqlmap, nuclei, amass, subfinder), exploitation (metasploit, sliver C2 for lab use), passwords (hashcat, john, hydra).
- **Malware *analysis*** — radare2, Ghidra, YARA, Volatility 3, Cuckoo-style sandbox notes. (Analysis and reverse engineering — not authoring.)
- **Productivity** — LibreOffice (real Excel/Word editing), PDF tooling (poppler, qpdf, ocrmypdf), note-taking.
- **Local AI** — Ollama + Open WebUI running fully offline. Local open-weight models aren't gated by a cloud provider, which is what matters for security research and air-gapped work. Plus an "AI pentest assistant" prompt pack.
- **Dev environment** — code-server (VS Code in the browser), full language runtimes, git + gh CLI, Docker-in-Docker for building lab targets.
- **Beautiful terminal** — zsh + Oh My Zsh + Powerlevel10k, a custom HOPEUP MOTD banner, a cohesive color theme.
- **Education layer** — a structured curriculum (coding, pentesting, malware analysis, red team) with a progress/credential model you can grow into a platform.

## What HOPEUP deliberately does NOT ship

- No ready-made malware, worms, ransomware, or live payloads.
- No detection-evasion / AV-bypass tooling aimed at operating against third parties.
- No "uncensored AI that writes you an exploit for target X."

Every offensive tool here is dual-use and standard in the field; HOPEUP gives you the workbench, not pre-built weapons. That line keeps HOPEUP a security platform rather than a liability.

## Quick start (Docker)

```bash
cd docker
docker compose up -d        # workbench + ollama + open-webui + code-server
docker compose exec hopeup zsh
```

- Open WebUI (local AI chat): http://localhost:3000
- code-server (VS Code):      http://localhost:8080

## Build the ISO

See [`iso/README.md`](iso/README.md). In short: `sudo ./iso/build.sh` on a Debian/Kali host.

## The `hopeup` CLI — your front door

```
hopeup learn list|open <module>   # learning tracks & labs
hopeup cheat <topic>              # copy-paste command cheatsheets
hopeup ai                         # local AI endpoints & models
hopeup engage new <client>        # start a pentest engagement (scope→report)
hopeup engage scope               # show active engagement scope
hopeup report build               # render the client report to PDF
hopeup tools [category]           # list the installed toolset
```

## Customer engagement workflow (A → Z)

HOPEUP ships a full consulting flow so a tester can take a client from intake to a
submittable report:

1. `hopeup engage new acme` → creates a dated folder from templates.
2. Fill **01-SCOPE.md** (authorization, in/out of scope, rules of engagement) — nothing runs until it's signed.
3. Work the **02-METHODOLOGY.md** checklist (recon → scan → exploit → post-ex → report), logging commands with `script`.
4. Record each issue in **03-FINDINGS.md**; drop evidence in `evidence/`.
5. `hopeup report build` → a styled **PDF** (cover, exec summary, scope, methodology, findings) ready to send the client.

Covers red, blue, and purple: offensive tooling + defensive/detection stack (`purple-team.list`) + purple-team notes in the methodology.

## Layout

```
hopeup/
├── README.md              # this file
├── bin/hopeup             # the control CLI
├── docker/                # Dockerfile + compose stack (workbench+AI+VS Code)
├── config/                # zshrc, p10k, MOTD banner
├── iso/                   # live-build config + build script (full ISO)
├── packages/              # tool lists (the source of "what's installed")
├── ai/                    # Ollama/Open WebUI setup + assistant prompt packs
├── engagements/           # client workflow: templates + PDF report pipeline
├── website/              # enterprise marketing + sales site with integrated AI
├── education/             # curriculum: foundations, web, wireless, ai-security… + cheatsheets
└── branding/              # theme colors, logo spec
```

## Roadmap (honest)

1. **v0.1** — Docker workbench boots, tools present, AI + code-server reachable. *(this scaffold)*
2. **v0.2** — Live ISO builds cleanly in a VM.
3. **v0.3** — Theming polished, AI assistant prompt pack, 2–3 education modules.
4. **v1.0** — Installable OS + first full course track + progress tracking.

A learn-to-earn / certification platform and social features are a *separate web application*, not an OS feature — tracked under a future `platform/` repo.
