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

## Build it

**Option A — Docker (reproducible, works anywhere):**
```bash
cd hopeup                       # repo root
docker build -f os/Dockerfile.build -t hopeup-os-builder .
docker run --privileged -v "$PWD/os/dist:/hopeup/os/dist" hopeup-os-builder
# → os/dist/hopeup-os-<ver>-amd64.hybrid.iso  (+ SHA256SUMS)
```

**Option B — on a Debian/Kali host:**
```bash
sudo apt update && sudo apt install -y live-build git qemu-utils
cd os && sudo ./build.sh
```

**Reproducible build** (pin the Kali archive to a snapshot):
```bash
sudo KALI_SNAPSHOT=20261215 ./build.sh
```
**Sign it:** `sudo HOPEUP_GPG_KEY=you@example.com ./build.sh` → `dist/SHA256SUMS.asc`.

**Make a VM image** (QEMU qcow2 + VirtualBox OVA):
```bash
./make-vm.sh dist/hopeup-os-<ver>-amd64.hybrid.iso
```

The ISO boots as a live USB or in a VM. The local AI model is **baked into the
image** during the build (hook `0300-bake-ai`); if that step had no network,
`hopeup-firstboot` pulls it once on first boot.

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

## Roadmap — complete ✅
- [x] live-build pipeline (Kali rolling) + curated toolset
- [x] Terminal theme (zsh + starship + tmux split dashboard) + fastfetch banner
- [x] Offline `hopeup-ai` grounded in the cheatsheets
- [x] Hardening & privacy defaults (firewall, AppArmor, sysctl, MAC randomization)
- [x] Pin the Kali snapshot for reproducible builds (`KALI_SNAPSHOT`)
- [x] Bake the AI model into the ISO (`0300-bake-ai`), first-boot fallback
- [x] Signed `SHA256SUMS` + VM images (qcow2/OVA via `make-vm.sh`)
- [x] Reproducible container build (`Dockerfile.build`)

Everything needed to produce the ISO is here. Run one of the build commands above
on a machine with the disk/network for it (this is a multi-GB image build).
