#!/usr/bin/env bash
# One-command launcher for the HOPEUP OS VM — no glob/quoting headaches.
#   ./run-vm.sh            boot the live ISO + attach the disk (install-ready)
#   ./run-vm.sh live       boot the live ISO only (quick look, no disk)
# Picks the newest ISO/qcow2 in dist/ automatically. Renders at 1920x1080 via
# qxl-vga (kernel DRM); gtk zoom-to-fit scales fullscreen cleanly (no smearing).
set -euo pipefail
cd "$(dirname "$0")"
RAM="${VM_RAM:-4096}"
# Render at 1280x720 so fonts/icons are BIG and readable, then zoom-to-fit
# scales it up to fill the screen smoothly. Want it sharper/smaller? e.g.
#   VM_XRES=1600 VM_YRES=900 ./run-vm.sh   (bigger number = smaller UI)
XRES="${VM_XRES:-1280}"; YRES="${VM_YRES:-720}"

ISO="$(ls -t dist/hopeup-os-*-amd64.hybrid.iso 2>/dev/null | head -1 || true)"
[ -n "$ISO" ] || { echo "No ISO in dist/ — run ./build.sh first."; exit 1; }
# Make a stale ISO obvious — if it wasn't just built, you may be booting an old one.
ISO_AGE_MIN=$(( ( $(date +%s) - $(stat -c %Y "$ISO" 2>/dev/null || echo 0) ) / 60 ))
printf 'ISO: %s  (built %s min ago)\n' "$(basename "$ISO")" "$ISO_AGE_MIN"
if [ "$ISO_AGE_MIN" -gt 180 ]; then
  echo "  ⚠  This ISO is over 3h old. If you just ran build.sh, it likely FAILED"
  echo "     (see the last 'E:' line in dist/build-*.log) and this is an OLD image."
fi
QCOW="$(ls -t dist/hopeup-os-*-amd64.qcow2 2>/dev/null | head -1 || true)"

ACCEL=(); if [ -w /dev/kvm ]; then ACCEL=(-enable-kvm -cpu host); fi

# Don't launch a second VM on top of a running one (avoids the qcow2 write-lock).
if pgrep -f "qemu-system-x86_64.*hopeup-os" >/dev/null 2>&1; then
  echo "A HOPEUP VM is already running. Close that window first, or run:"
  echo "    pkill -f qemu-system-x86_64"
  exit 1
fi

SSHPORT="${VM_SSH_PORT:-2222}"
# Start in real fullscreen by default so HOPEUP fills the whole laptop screen
# (no host panel, no QEMU menu bar, no side bars). zoom-to-fit keeps it crisp.
# Run  WINDOWED=1 ./run-vm.sh  if you want it in a window instead.
FS=(); [ "${WINDOWED:-0}" = "1" ] || FS=(-full-screen)
CMD=(qemu-system-x86_64 "${ACCEL[@]}" -m "$RAM" -smp 2
     -device "qxl-vga,xres=${XRES},yres=${YRES}"
     -display gtk,zoom-to-fit=on,grab-on-hover=off "${FS[@]}"
     -netdev "user,id=n0,hostfwd=tcp::${SSHPORT}-:22"
     -device virtio-net-pci,netdev=n0)

# Shared clipboard (copy/paste between your laptop and the VM). Needs a QEMU
# that supports the qemu-vdagent chardev; the guest already has spice-vdagent.
if qemu-system-x86_64 -chardev help 2>&1 | grep -qi 'qemu-vdagent'; then
  CMD+=(-device virtio-serial-pci
        -chardev qemu-vdagent,id=vdagent,name=vdagent,clipboard=on
        -device virtserialport,chardev=vdagent,name=com.redhat.spice.0)
  CLIP="on"
else
  CLIP="off (your QEMU is too old for the clipboard bridge)"
fi

CMD+=(-cdrom "$ISO")
if [ "${1:-}" != "live" ] && [ -n "$QCOW" ]; then
  CMD+=(-drive "file=${QCOW},if=virtio" -boot d)
fi

echo "==> Booting HOPEUP OS"
echo "    ISO : $ISO"
[ "${1:-}" != "live" ] && [ -n "$QCOW" ] && echo "    Disk: $QCOW"
echo "    GUI clipboard : ${CLIP}"
echo "    COPY/PASTE THAT ALWAYS WORKS — from a terminal on THIS computer:"
echo "        ssh hopeup@localhost -p ${SSHPORT}      (password: hopeup)"
echo "    That gives you a HOPEUP shell in your own terminal, so copy/paste"
echo "    uses your computer's clipboard. (Wait ~30s after boot for SSH.)"
echo "    (release mouse: Ctrl+Alt+G   |   quit: close the window)"
exec "${CMD[@]}"
