#!/usr/bin/env bash
# Build VM images from the HOPEUP OS ISO.
#   ./make-vm.sh dist/hopeup-os-<ver>-amd64.hybrid.iso
# Produces a qcow2 disk and (if VBoxManage present) an .ova appliance.
set -euo pipefail
# Accept one ISO, a glob, or several; always use the NEWEST match so a leftover
# old ISO can never be selected.
[ "$#" -ge 1 ] || { echo "usage: make-vm.sh <iso-or-glob>"; exit 1; }
ISO="$(ls -t "$@" 2>/dev/null | head -1 || true)"
[ -n "$ISO" ] && [ -f "$ISO" ] || { echo "No ISO matched: $* — run ./build.sh first."; exit 1; }
OUT="$(dirname "$ISO")"; NAME="$(basename "$ISO" .hybrid.iso)"
SIZE="${VM_DISK_SIZE:-30G}"; RAM="${VM_RAM:-4096}"
echo "==> Using ISO: $ISO"

command -v qemu-img >/dev/null || { echo "Install qemu-utils"; exit 1; }
echo "==> Creating qcow2 disk (${SIZE})"
rm -f "${OUT}/${NAME}.qcow2"     # overwrite any stale disk from a prior build
qemu-img create -f qcow2 "${OUT}/${NAME}.qcow2" "${SIZE}"
echo "    Boot/install with (widescreen, auto-resizes to the window):"
echo "    qemu-system-x86_64 -enable-kvm -m ${RAM} -smp 2 \\"
echo "      -device qxl-vga,xres=1280,yres=720 -display gtk,grab-on-hover=off \\"
echo "      -cdrom '${ISO}' -drive file='${OUT}/${NAME}.qcow2',if=virtio -boot d"
echo "    Or just:  ./run-vm.sh"

if command -v VBoxManage >/dev/null; then
  echo "==> Building VirtualBox OVA"
  VM="HOPEUP-OS"; VBoxManage createvm --name "$VM" --ostype Debian_64 --register
  VBoxManage modifyvm "$VM" --memory "$RAM" --vram 128 --nic1 nat --audio none --usb on
  VBoxManage storagectl "$VM" --name SATA --add sata --controller IntelAhci
  qemu-img convert -O vmdk "${OUT}/${NAME}.qcow2" "${OUT}/${NAME}.vmdk"
  VBoxManage storageattach "$VM" --storagectl SATA --port 0 --device 0 --type hdd --medium "${OUT}/${NAME}.vmdk"
  VBoxManage storageattach "$VM" --storagectl SATA --port 1 --device 0 --type dvddrive --medium "$ISO"
  VBoxManage export "$VM" --output "${OUT}/${NAME}.ova"
  VBoxManage unregistervm "$VM" --delete
  echo "==> OVA: ${OUT}/${NAME}.ova"
else
  echo "==> (install VirtualBox for .ova export; qcow2 is ready for QEMU/KVM)"
fi
