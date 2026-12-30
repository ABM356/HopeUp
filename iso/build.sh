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

# 3b. Desktop theming (wallpaper + autostart theme applier) — must be injected
#     BEFORE the build, since includes.chroot is consumed during it.
mkdir -p "$INC/usr/share/backgrounds/hopeup" "$INC/opt/hopeup/branding" "$INC/etc/skel/.config/autostart"
cp "$REPO/config/desktop/wallpaper.svg"  "$INC/usr/share/backgrounds/hopeup/wallpaper.svg"
cp "$REPO/config/desktop/wallpaper.svg"  "$INC/opt/hopeup/branding/wallpaper.svg"
cp "$REPO/config/desktop/apply-theme.sh" "$INC/opt/hopeup/branding/apply-theme.sh"
cat > "$INC/etc/skel/.config/autostart/hopeup-theme.desktop" <<'DESK'
[Desktop Entry]
Type=Application
Name=HOPEUP theme
Exec=/opt/hopeup/branding/apply-theme.sh
X-GNOME-Autostart-enabled=true
DESK

# Also ship the CLI, courses, engagements and AI prompts into the live system.
mkdir -p "$INC/usr/local/bin" "$INC/opt/hopeup"
cp "$REPO/bin/hopeup" "$REPO/bin/hopeup-learn-check" "$REPO/bin/hopeup-scan" "$REPO/bin/hopeup-filescan" "$INC/usr/local/bin/"
chmod +x "$INC/usr/local/bin/hopeup" "$INC/usr/local/bin/hopeup-learn-check" "$INC/usr/local/bin/hopeup-scan" "$INC/usr/local/bin/hopeup-filescan"
cp -r "$REPO/education" "$REPO/engagements" "$REPO/ai" "$REPO/packages" "$INC/opt/hopeup/"
echo 'export HOPEUP_ROOT=/opt/hopeup' >> "$INC/etc/skel/.zshrc"

# 4. Build.
cd "$WORK"
echo "[*] Running live-build (this takes a while and needs network + disk)..."
./build.sh --variant hopeup --verbose

echo "[*] Done. ISO(s):"
ls -lh "$WORK"/images/*.iso 2>/dev/null || echo "    check $WORK/images/"
