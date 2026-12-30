# Building the HOPEUP Live ISO

HOPEUP uses **Kali's own `live-build` pipeline** — the exact tooling the Kali team
uses to produce official images. We inject our package lists and theming into a
custom "variant", so the result is a clean, reproducible, installable OS.

## Requirements
- A Kali Linux or Debian host (a VM is fine), ~25 GB free disk, decent network.
- Run as root.

## Build
```bash
sudo ./iso/build.sh
```
The script will:
1. Install `live-build` and clone Kali's `live-build-config`.
2. Merge every `packages/*.list` into a `variant-hopeup` package list.
3. Copy the terminal theming/MOTD into the live filesystem.
4. Run the build and drop a bootable `.iso`.

## Test it
```bash
# In QEMU:
qemu-system-x86_64 -m 4096 -enable-kvm -cdrom iso/live-build/images/hopeup-*.iso
```
Or attach the ISO to a VirtualBox/VMware VM, or flash to USB with `dd`.

## Notes
- First build is slow (downloads all packages). Subsequent builds reuse the cache.
- To change what's installed, edit files in `packages/` and rebuild — never hand-edit
  the generated variant.
- Desktop environment: Kali's default (Xfce). To switch to GNOME/KDE, set the variant
  flavour in `live-build/build.sh` args.
