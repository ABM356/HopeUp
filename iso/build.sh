#!/usr/bin/env bash
# HOPEUP live ISO builder — wraps Kali's live-build (same tooling Kali itself uses).
# Run on a Kali or Debian host:  sudo ./iso/build.sh
# Output: a bootable hopeup-<date>-amd64.iso you can flash to USB or boot in a VM.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/.." && pwd)"
WORK="$HERE/live-build"

echo "[*] HOPEUP ISO build starting"

# 1. Dependencies (Kali's live-build config)
if ! command -v lb >/dev/null 2>&1 || [ ! -d /usr/share/kali-live-build-config ]; then
  echo "[*] Installing live-build + kali config..."
  apt-get update
  apt-get install -y git live-build simple-cdd cdebootstrap curl
  git clone --depth=1 https://gitlab.com/kalilinux/build-scripts/live-build-config.git "$WORK"
fi
[ -d "$WORK" ] || git clone --depth=1 https://gitlab.com/kalilinux/build-scripts/live-build-config.git "$WORK"

# 2. Inject HOPEUP package selection into a custom variant.
VARIANT="$WORK/kali-config/variant-hopeup"
mkdir -p "$VARIANT/package-lists"
# Merge every list in packages/ into one live-build package list.
cat "$REPO"/packages/*.list | grep -vE '^\s*(#|$)' | sort -u \
  > "$VARIANT/package-lists/hopeup.list.chroot"
echo "[*] $(wc -l < "$VARIANT/package-lists/hopeup.list.chroot") packages selected"

# 3. Inject theming via includes.chroot (files land at / in the live system).
INC="$VARIANT/includes.chroot"
mkdir -p "$INC/etc/skel" "$INC/etc"
cp "$REPO/config/zshrc"    "$INC/etc/skel/.zshrc"
cp "$REPO/config/p10k.zsh" "$INC/etc/skel/.p10k.zsh"
cp "$REPO/config/motd"     "$INC/etc/motd"

# 4. Build.
cd "$WORK"
echo "[*] Running live-build (this takes a while and needs network + disk)..."
./build.sh --variant hopeup --verbose

echo "[*] Done. ISO(s):"
ls -lh "$WORK"/images/*.iso 2>/dev/null || echo "    check $WORK/images/"
