#!/usr/bin/env bash
# HOPEUP OS image builder — Kali-derived live ISO via live-build.
# Run on a Debian/Kali host:  sudo ./build.sh
# Produces: hopeup-os-<date>-amd64.hybrid.iso
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
DATE="$(date +%Y%m%d)"
WORK="${HERE}/.build"
ARCH="amd64"

command -v lb >/dev/null || { echo "Install live-build first:  sudo apt install -y live-build"; exit 1; }
[ "$(id -u)" -eq 0 ] || { echo "Run as root (sudo)."; exit 1; }

echo "==> Preparing live-build workspace"
rm -rf "$WORK"; mkdir -p "$WORK"; cd "$WORK"

# Kali-based live-build config (rolling). Mirrors are Kali's; the Kali archive key
# is installed by the kali-archive-keyring package on a Kali host.
lb config \
  --distribution kali-rolling \
  --architecture "$ARCH" \
  --archive-areas "main contrib non-free non-free-firmware" \
  --apt-indices false \
  --apt-recommends true \
  --debootstrap-options "--variant=minbase" \
  --mirror-bootstrap   "http://http.kali.org/kali" \
  --mirror-binary      "http://http.kali.org/kali" \
  --iso-application "HOPEUP OS" \
  --iso-publisher "HOPEUP" \
  --iso-volume "HOPEUP-OS-${DATE}"

echo "==> Overlaying HOPEUP config (packages, terminal, AI, branding)"
mkdir -p config/package-lists config/includes.chroot config/hooks/live
cp -r "${HERE}/config/package-lists/." config/package-lists/
cp -r "${HERE}/config/includes.chroot/." config/includes.chroot/

# terminal theme -> every new user's home
install -D -m644 "${HERE}/terminal/zshrc"        config/includes.chroot/etc/skel/.zshrc
install -D -m644 "${HERE}/terminal/tmux.conf"    config/includes.chroot/etc/skel/.tmux.conf
install -D -m644 "${HERE}/terminal/starship.toml" config/includes.chroot/etc/skel/.config/starship.toml

# local AI assistant + hopeup CLI -> on PATH
install -D -m755 "${HERE}/ai/hopeup-ai"          config/includes.chroot/usr/local/bin/hopeup-ai
install -D -m755 "${HERE}/../bin/hopeup"          config/includes.chroot/usr/local/bin/hopeup
cp -r "${HERE}/../education"                      config/includes.chroot/opt/hopeup 2>/dev/null || true

# branding
install -D -m644 "${HERE}/branding/motd"         config/includes.chroot/etc/motd

# first-boot hook (sets zsh default, pulls the local AI model once if online)
install -D -m755 "${HERE}/config/hooks/live/0100-hopeup.hook.chroot" config/hooks/live/0100-hopeup.hook.chroot 2>/dev/null || true

echo "==> Building image (this takes a while and needs lots of disk + network)"
lb build 2>&1 | tee "${HERE}/build-${DATE}.log"

ISO=$(ls -1 live-image-*.hybrid.iso 2>/dev/null | head -1 || true)
if [ -n "${ISO}" ]; then
  OUT="${HERE}/hopeup-os-${DATE}-${ARCH}.hybrid.iso"
  mv "${ISO}" "${OUT}"
  ( cd "${HERE}" && sha256sum "$(basename "${OUT}")" > "$(basename "${OUT}").sha256" )
  echo "==> Done: ${OUT}"
else
  echo "Build did not produce an ISO — see build-${DATE}.log"; exit 1
fi
