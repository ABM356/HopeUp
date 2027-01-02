#!/usr/bin/env bash
# HOPEUP OS image builder — Kali-derived live ISO via live-build.
# Run on a Debian/Kali host (or in the provided Docker container, see Dockerfile.build):
#     sudo ./build.sh
# Produces: dist/hopeup-os-<ver>-amd64.hybrid.iso  (+ SHA256SUMS, optional .asc signature)
#
# Reproducible builds: set KALI_SNAPSHOT=YYYYMMDD to pin the Kali archive to a
# snapshot (via snapshot.kali.org). Unset = rolling (latest).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
VER="${HOPEUP_VERSION:-$(date +%Y.%m.%d-%H%M)}"   # time included: every build is unique
ARCH="${ARCH:-amd64}"
WORK="${HERE}/.build"
DIST="${HERE}/dist"
KALI_SNAPSHOT="${KALI_SNAPSHOT:-}"          # e.g. 20261215 for a reproducible build
GPG_KEY="${HOPEUP_GPG_KEY:-}"               # key id/email to sign SHA256SUMS (optional)
export HOPEUP_AI_MODEL="${HOPEUP_AI_MODEL:-llama3.2:3b}"

command -v lb >/dev/null || { echo "Install live-build:  sudo apt install -y live-build"; exit 1; }
[ "$(id -u)" -eq 0 ] || { echo "Run as root (sudo)."; exit 1; }

# Pin to a Kali snapshot for a reproducible build, or use the rolling mirror.
if [ -n "$KALI_SNAPSHOT" ]; then
  MIRROR="http://snapshot.kali.org/kali/${KALI_SNAPSHOT}"
  echo "==> Reproducible build pinned to Kali snapshot ${KALI_SNAPSHOT}"
else
  MIRROR="http://http.kali.org/kali"
  echo "==> Rolling build (set KALI_SNAPSHOT=YYYYMMDD to pin)"
fi

echo "==> Preparing live-build workspace"
# A previous/interrupted build can leave the chroot's proc/sys/dev mounted.
# Unmount them (deepest first) BEFORE rm -rf, or rm floods 'Operation not
# permitted' on mounted kernel filesystems and never cleans up.
if [ -d "$WORK" ]; then
  ( cd "$WORK" && lb clean --purge >/dev/null 2>&1 ) || true
  for _i in 1 2 3; do
    grep " ${WORK}/" /proc/mounts 2>/dev/null | awk '{print $2}' | sort -r \
      | while read -r _mp; do umount -lf "$_mp" 2>/dev/null || true; done
    grep -q " ${WORK}/" /proc/mounts 2>/dev/null || break
    sleep 1
  done
fi
rm -rf "$WORK"; mkdir -p "$WORK" "$DIST"
# Remove previous HOPEUP images so a stale ISO/qcow2 can never be picked up by
# make-vm.sh / run-vm.sh after a failed or repeated build. (Build logs are kept.)
if ls "$DIST"/hopeup-os-*.hybrid.iso "$DIST"/hopeup-os-*.qcow2 >/dev/null 2>&1; then
  echo "    Clearing old images from dist/ (so only THIS build remains):"
  ls -1 "$DIST"/hopeup-os-*.hybrid.iso "$DIST"/hopeup-os-*.qcow2 2>/dev/null | sed 's/^/      rm /'
  rm -f "$DIST"/hopeup-os-*.hybrid.iso "$DIST"/hopeup-os-*.qcow2
fi
cd "$WORK"

lb config \
  --distribution kali-rolling \
  --architecture "$ARCH" \
  --archive-areas "main contrib non-free non-free-firmware" \
  --apt-indices false \
  --apt-recommends true \
  --security false \
  --updates false \
  --backports false \
  --keyring-packages "kali-archive-keyring" \
  --debootstrap-options "--variant=minbase" \
  --mirror-bootstrap   "$MIRROR" \
  --mirror-binary      "$MIRROR" \
  --iso-application "HOPEUP OS" \
  --iso-publisher "HOPEUP" \
  --iso-volume "HOPEUP-OS-${VER}" \
  --bootappend-live "boot=live components quiet splash username=hopeup user-fullname=HOPEUP hostname=hopeup"

# Inject the Kali archive signing key into the chroot BEFORE apt update runs,
# so signature verification works even though only debian-archive-keyring is
# present after bootstrap. live-build installs config/archives/*.key early.
echo "==> Providing the Kali archive key to the build"
mkdir -p config/archives
KALI_KR="/usr/share/keyrings/kali-archive-keyring.gpg"
if [ -f "$KALI_KR" ] && command -v gpg >/dev/null; then
  gpg --no-default-keyring --keyring "$KALI_KR" --armor --export > config/archives/kali.key.chroot 2>/dev/null || true
  printf 'deb %s kali-rolling main contrib non-free non-free-firmware\n' "$MIRROR" > config/archives/kali.list.chroot
  # NOTE: deliberately NO *.binary copies. The installed image already gets the
  # kali-rolling line in /etc/apt/sources.list plus the kali-archive-keyring
  # package; adding kali.list.binary would duplicate the source and make
  # `apt update` warn "Target ... is configured multiple times".
  echo "    Kali key exported for the build chroot (config/archives/)"
else
  echo "    WARN: $KALI_KR not found — installing kali-archive-keyring:"
  echo "          sudo apt install -y kali-archive-keyring   then re-run."
fi

echo "==> Overlaying HOPEUP config (packages, terminal, AI, branding, hooks)"
mkdir -p config/package-lists config/includes.chroot config/hooks/live
cp -r "${HERE}/config/package-lists/." config/package-lists/
cp -r "${HERE}/config/includes.chroot/." config/includes.chroot/

install -D -m644 "${HERE}/terminal/zshrc"         config/includes.chroot/etc/skel/.zshrc
install -D -m644 "${HERE}/terminal/tmux.conf"     config/includes.chroot/etc/skel/.tmux.conf
install -D -m644 "${HERE}/terminal/starship.toml" config/includes.chroot/etc/skel/.config/starship.toml
install -D -m755 "${HERE}/ai/hopeup-ai"           config/includes.chroot/usr/local/bin/hopeup-ai
# install the whole HOPEUP command suite (hopeup + all hopeup-* helpers)
for f in "${HERE}"/../bin/hopeup*; do
  [ -f "$f" ] && install -D -m755 "$f" "config/includes.chroot/usr/local/bin/$(basename "$f")"
done
cp -r "${HERE}/../education"                       config/includes.chroot/opt/hopeup 2>/dev/null || true
install -D -m644 "${HERE}/branding/motd"          config/includes.chroot/etc/motd

# HOPEUP visual branding (wallpaper, login background, boot/emblem, logo)
install -D -m644 "${HERE}/branding/wallpaper.png" config/includes.chroot/usr/share/backgrounds/hopeup/wallpaper.png
install -D -m644 "${HERE}/branding/login-bg.png"  config/includes.chroot/usr/share/backgrounds/hopeup/login-bg.png
install -D -m644 "${HERE}/branding/grub-bg.png"   config/includes.chroot/usr/share/backgrounds/hopeup/grub-bg.png
install -D -m644 "${HERE}/branding/logo.png"      config/includes.chroot/usr/share/hopeup/logo.png
install -D -m644 "${HERE}/branding/logo-256.png"  config/includes.chroot/usr/share/hopeup/logo-256.png

# Animated boot splash (Plymouth): theme script + glowing dot + galaxy backdrop
PLY=config/includes.chroot/usr/share/plymouth/themes/hopeup
install -D -m644 "${HERE}/plymouth/hopeup/hopeup.plymouth" "${PLY}/hopeup.plymouth"
install -D -m644 "${HERE}/plymouth/hopeup/hopeup.script"   "${PLY}/hopeup.script"
install -D -m644 "${HERE}/plymouth/hopeup/dot.png"         "${PLY}/dot.png"
install -D -m644 "${HERE}/branding/wallpaper.png"          "${PLY}/background.png"

# Live animated galaxy wallpaper (nebula drift + flying stars)
install -D -m755 "${HERE}/live-wallpaper/hopeup-live-wallpaper" \
  config/includes.chroot/usr/local/bin/hopeup-live-wallpaper

# HOPEUP boot-menu background (GRUB + isolinux) — replaces the Kali/Debian menu
# art. Image-only override: boot logic is untouched, so this cannot break boot.
for ldr in grub-pc grub-efi isolinux; do
  install -D -m644 "${HERE}/branding/boot-splash.png"     "config/bootloaders/${ldr}/splash.png"
done
install -D -m644 "${HERE}/branding/boot-splash-640.png"   "config/bootloaders/isolinux/splash.png" 2>/dev/null || true

# pass the chosen AI model into the build-time bake hook
mkdir -p config/includes.chroot/etc/hopeup
echo "HOPEUP_AI_MODEL=${HOPEUP_AI_MODEL}" > config/includes.chroot/etc/hopeup/ai.env

for hook in "${HERE}"/config/hooks/live/*.hook.chroot; do
  [ -e "$hook" ] && install -D -m755 "$hook" "config/hooks/live/$(basename "$hook")"
done

echo "==> Building image (needs lots of disk + network; 20–60+ min)"
lb build 2>&1 | tee "${DIST}/build-${VER}.log"
LB_RC=${PIPESTATUS[0]}

ISO=$(ls -1 live-image-*.hybrid.iso 2>/dev/null | head -1 || true)
if [ "${LB_RC}" -ne 0 ] || [ -z "${ISO}" ]; then
  echo
  echo "################################################################"
  echo "##  BUILD FAILED — no new ISO was produced.                   ##"
  echo "##  Do NOT boot the VM: run-vm.sh would launch your OLD ISO.  ##"
  echo "##  The cause is the LAST 'E:' line in:                       ##"
  echo "##     dist/build-${VER}.log"
  echo "##  (paste that line to HOPEUP support / Claude to fix it).   ##"
  echo "################################################################"
  grep -E "^E:|has no installation candidate|Unable to locate" "${DIST}/build-${VER}.log" | tail -5 || true
  exit 1
fi

OUT="hopeup-os-${VER}-${ARCH}.hybrid.iso"
mv "${ISO}" "${DIST}/${OUT}"
cd "${DIST}"
sha256sum "${OUT}" > SHA256SUMS
echo "==> Checksums: $(cat SHA256SUMS)"

# Optional detached signature of the checksum file
if [ -n "$GPG_KEY" ] && command -v gpg >/dev/null; then
  gpg --default-key "$GPG_KEY" --armor --detach-sign --output SHA256SUMS.asc SHA256SUMS
  echo "==> Signed: dist/SHA256SUMS.asc  (verify: gpg --verify SHA256SUMS.asc SHA256SUMS)"
else
  echo "==> (set HOPEUP_GPG_KEY to sign SHA256SUMS)"
fi

echo
echo "################################################################"
echo "##  BUILD COMPLETED SUCCESSFULLY                              ##"
echo "################################################################"
echo "==> ISO: dist/${OUT}  ($(du -h "${DIST}/${OUT}" 2>/dev/null | cut -f1))"
echo "    Next:  ./make-vm.sh dist/${OUT} && ./run-vm.sh"
