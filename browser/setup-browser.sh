#!/usr/bin/env bash
# Set up the HOPEUP browser experience: a themed Firefox profile + the AI sidebar
# extension (load in Chrome via chrome://extensions > Load unpacked, or Firefox
# about:debugging). Run inside HOPEUP.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"

if command -v firefox >/dev/null; then
  PROF="$HOME/.hopeup-firefox"
  mkdir -p "$PROF"
  cp "$HERE/firefox/user.js" "$PROF/user.js"
  echo "[*] Firefox profile prefs at $PROF/user.js"
  echo "    Launch: firefox --profile \"$PROF\""
  echo "    Import bookmarks: $HERE/firefox/bookmarks.html (Library > Import)"
fi

echo "[*] Load the AI sidebar extension:"
echo "    Chrome/Chromium: chrome://extensions → Developer mode → Load unpacked → $HERE/extension"
echo "    Firefox:         about:debugging → This Firefox → Load Temporary Add-on → $HERE/extension/manifest.json"
echo "[*] Make sure the HOPEUP AI backend is running (hopeup ai / docker compose up ollama open-webui)."
