# HOPEUP OS — a Kali-derived security workstation

A custom, beautiful, privacy-respecting Linux build for **authorized security
testing and learning**. Built on top of Kali Linux with `live-build`, it ships a
curated toolset, a colorful split-pane terminal, and a **local (offline) AI
assistant** wired into the HOPEUP cheatsheets.

> ⚖️ **Ethics & scope.** HOPEUP OS is for authorized penetration testing, CTFs,
> research, and defense. Every tool here is used **only** against systems you own
> or are explicitly authorized to test. The privacy features exist to protect the
> tester and client data — not to evade accountability. Unauthorized access is
> illegal; this project does not support it.

## What's inside
- **Base:** Kali Linux rolling (via `live-build`, Kali recipe)
- **Tools:** curated pentest/blue-team set (see `config/package-lists/hopeup.list.chroot`)
- **Terminal:** zsh + starship prompt + tmux split layout, HOPEUP colors (`terminal/`)
- **Local AI:** `hopeup-ai` — an **offline** assistant backed by Ollama, grounded
  in the HOPEUP cheatsheets (`ai/`). No data leaves the machine.
- **`hopeup` CLI:** the same command set as the platform (`hopeup sheet <topic>`)
- **Branding:** boot splash, wallpaper, MOTD (`branding/`)

## Build it (on a Debian/Kali host)
```bash
sudo apt update && sudo apt install -y live-build git
cd os
sudo ./build.sh            # produces hopeup-os-<date>-amd64.hybrid.iso
```
The ISO boots as a live USB or in a VM. First boot runs `firstboot.sh` to pull the
local AI model (optional, needs network once).

## Layout
```
os/
├── build.sh                      # live-build orchestration
├── config/
│   ├── package-lists/            # what gets installed
│   └── includes.chroot/          # files overlaid onto the image (/etc/skel, /usr/local/bin …)
├── terminal/                     # zshrc, tmux.conf, starship.toml, colors
├── ai/hopeup-ai                  # offline AI assistant CLI (Ollama + cheatsheets)
└── branding/                     # wallpaper, splash, MOTD
```

## Local AI model
The offline assistant uses **Ollama**. Default model: **`llama3.2:3b`** — small, fast,
runs on a laptop. Enable it once (needs network for the pull only):
```bash
hopeup-firstboot            # pulls the model; afterwards everything is offline
hopeup-ai "how do I kerberoast a user?"
```
Alternatives (set `HOPEUP_AI_MODEL`): `qwen2.5:3b` (great at commands/code),
`mistral:7b` (stronger, needs more RAM). Answers are grounded in the local cheatsheets.

## Hardening & privacy (applied at build)
- **Firewall:** `ufw` default-deny inbound, allow outbound
- **AppArmor** enabled; **sysctl** network/kernel hardening (`/etc/sysctl.d/90-hopeup.conf`)
- **MAC randomization** for Wi-Fi (NetworkManager) to protect the tester's identity
- No shell-history leakage of secrets; no telemetry
- These protect the tester and client data — not to evade accountability.

## Roadmap
- [x] live-build pipeline (Kali rolling) + curated toolset
- [x] Terminal theme (zsh + starship + tmux split dashboard) + fastfetch banner
- [x] Offline `hopeup-ai` grounded in the cheatsheets; model via `hopeup-firstboot`
- [x] Hardening & privacy defaults (firewall, AppArmor, sysctl, MAC randomization)
- [ ] Pin the Kali snapshot for reproducible builds
- [ ] Bake the AI model into the ISO (no first-boot pull)
- [ ] Signed ISO + checksums, VM images (OVA)
