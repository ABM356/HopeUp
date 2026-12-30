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

## Roadmap (starting next week)
- [ ] Pin the Kali snapshot + reproducible build
- [ ] Finish terminal theme (powerlevel/starship, tmux split dashboard)
- [ ] Package `hopeup-ai` with the cheatsheet corpus baked in
- [ ] Hardening & privacy defaults (firewall, MAC randomization, no telemetry)
- [ ] Signed ISO + checksums, VM images (OVA)
