#!/bin/sh
# HOPEUP bootstrap / self-update.
# Run this INSIDE HOPEUP OS to pull the latest CLI, offline AI and terminal
# WITHOUT rebuilding the ISO. One line to type (no copy-paste needed):
#
#   curl -sL https://raw.githubusercontent.com/ABM356/HopeUp/main/install.sh | sudo bash
#
set -u
REPO=/opt/hopeup/src
echo "[*] HOPEUP bootstrap — fetching the latest CLI"

command -v git >/dev/null 2>&1 || { apt-get update >/dev/null 2>&1; apt-get install -y git >/dev/null 2>&1; }

if [ -d "$REPO/.git" ]; then
  # Force to the latest main even if the local clone diverged or is shallow.
  git -C "$REPO" fetch --depth 1 origin main 2>/dev/null \
    && git -C "$REPO" reset --hard origin/main 2>/dev/null \
    || git -C "$REPO" pull --ff-only 2>/dev/null || true
else
  mkdir -p "$(dirname "$REPO")"
  git clone --depth 1 https://github.com/ABM356/HopeUp "$REPO" || {
    echo "[x] clone failed — check network (the VM needs internet)."; exit 1; }
fi

# HOPEUP commands + offline AI
install -m755 "$REPO"/bin/hopeup*            /usr/local/bin/ 2>/dev/null && echo "  ok: commands -> /usr/local/bin"
[ -f "$REPO/os/ai/hopeup-ai" ] && install -m755 "$REPO/os/ai/hopeup-ai" /usr/local/bin/hopeup-ai && echo "  ok: offline AI"

# Shell experience (prompt/aliases/welcome) for the real user + future users
U="${SUDO_USER:-hopeup}"; H="$(getent passwd "$U" 2>/dev/null | cut -d: -f6)"; [ -n "$H" ] || H="/home/$U"
if [ -f "$REPO/os/terminal/zshrc" ]; then
  cp "$REPO/os/terminal/zshrc" "$H/.zshrc" 2>/dev/null && chown "$U:$U" "$H/.zshrc" 2>/dev/null
  cp "$REPO/os/terminal/zshrc" /etc/skel/.zshrc 2>/dev/null || true
  echo "  ok: ~/.zshrc (new prompt — open a NEW terminal to see it)"
fi

# Fastfetch: compact logo + trimmed info so the welcome banner never wraps.
FF_SRC="$REPO/os/config/includes.chroot/etc/skel/.config/fastfetch/config.jsonc"
LOGO_SRC="$REPO/os/config/includes.chroot/etc/hopeup/logo.txt"
if [ -f "$LOGO_SRC" ] && [ -f "$FF_SRC" ]; then
  install -D -m644 "$LOGO_SRC" /etc/hopeup/logo.txt 2>/dev/null
  install -D -m644 "$FF_SRC" "$H/.config/fastfetch/config.jsonc" 2>/dev/null
  install -D -m644 "$FF_SRC" /etc/skel/.config/fastfetch/config.jsonc 2>/dev/null
  chown -R "$U:$U" "$H/.config/fastfetch" 2>/dev/null
  echo "  ok: compact welcome banner (no more wrapping)"
fi

# Terminal: enable copy-on-select (select text = copied; paste = Ctrl+Shift+V)
QT="$H/.config/qterminal.org/qterminal.ini"
mkdir -p "$(dirname "$QT")" 2>/dev/null
if [ -f "$QT" ]; then
  grep -q '^CopyOnSelect=' "$QT" && sed -i 's/^CopyOnSelect=.*/CopyOnSelect=true/' "$QT" \
    || sed -i '0,/^\[General\]/s//[General]\nCopyOnSelect=true/' "$QT"
else
  printf '[General]\nCopyOnSelect=true\nAskOnExit=false\n' > "$QT"
fi
chown -R "$U:$U" "$(dirname "$QT")" 2>/dev/null
echo "  ok: terminal copy-on-select (select text to copy, Ctrl+Shift+V to paste)"

# Kill the duplicate apt source (the 'configured multiple times' warning)
rm -f /etc/apt/sources.list.d/kali.list 2>/dev/null && echo "  ok: removed duplicate apt source"

# Enable SSH so you get reliable copy-paste from your host terminal
apt-get install -y openssh-server >/dev/null 2>&1 && systemctl enable --now ssh 2>/dev/null \
  && echo "  ok: SSH on (from your laptop:  ssh hopeup@localhost -p 2222)"

echo "[/] Done. Open a NEW terminal, then run:  hopeup doctor"
