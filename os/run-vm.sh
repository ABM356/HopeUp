#!/usr/bin/env bash
# One-command launcher for the HOPEUP OS VM — no glob/quoting headaches.
#   ./run-vm.sh            boot the live ISO + attach the disk (install-ready)
#   ./run-vm.sh live       boot the live ISO only (quick look, no disk)
# Picks the newest ISO/qcow2 in dist/ automatically. Widescreen 1280x720,
# widescreen via the qxl-vga QEMU device (kernel DRM), spice-vdagent clipboard.
set -euo pipefail
cd "$(dirname "$0")"
RAM="${VM_RAM:-4096}"
XRES="${VM_XRES:-1280}"; YRES="${VM_YRES:-720}"

ISO="$(ls -t dist/hopeup-os-*-amd64.hybrid.iso 2>/dev/null | head -1 || true)"
[ -n "$ISO" ] || { echo "No ISO in dist/ — run ./build.sh first."; exit 1; }
QCOW="$(ls -t dist/hopeup-os-*-amd64.qcow2 2>/dev/null | head -1 || true)"

ACCEL=(); if [ -w /dev/kvm ]; then ACCEL=(-enable-kvm -cpu host); fi

CMD=(qemu-system-x86_64 "${ACCEL[@]}" -m "$RAM" -smp 2
     -device "qxl-vga,xres=${XRES},yres=${YRES}"
     -display gtk,grab-on-hover=off
     -cdrom "$ISO")

if [ "${1:-}" != "live" ] && [ -n "$QCOW" ]; then
  CMD+=(-drive "file=${QCOW},if=virtio" -boot d)
fi

echo "==> Booting HOPEUP OS"
echo "    ISO : $ISO"
[ "${1:-}" != "live" ] && [ -n "$QCOW" ] && echo "    Disk: $QCOW"
echo "    (release mouse: Ctrl+Alt+G   |   quit: close the window)"
exec "${CMD[@]}"
