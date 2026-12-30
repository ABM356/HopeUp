#!/usr/bin/env bash
# Apply the HOPEUP Xfce look. Safe to re-run. Runs per-user (needs a session).
set -euo pipefail
WALL=/opt/hopeup/branding/wallpaper.svg
[ -f "$WALL" ] || WALL=/usr/share/backgrounds/hopeup/wallpaper.svg

# Convert SVG → PNG once (Xfce wants a raster); needs rsvg-convert or inkscape.
PNG="$HOME/.local/share/hopeup-wallpaper.png"
mkdir -p "$(dirname "$PNG")"
if command -v rsvg-convert >/dev/null; then rsvg-convert -w 1920 -h 1080 "$WALL" -o "$PNG"
elif command -v inkscape >/dev/null; then inkscape "$WALL" --export-type=png -w 1920 -o "$PNG"
fi

if command -v xfconf-query >/dev/null && [ -n "${DISPLAY:-}" ]; then
  xfconf-query -c xsettings     -p /Net/ThemeName        -s "Kali-Dark" 2>/dev/null || true
  xfconf-query -c xsettings     -p /Net/IconThemeName    -s "Flat-Remix-Blue-Dark" 2>/dev/null || true
  # Set wallpaper on every monitor/workspace prop that exists.
  for p in $(xfconf-query -c xfce4-desktop -l 2>/dev/null | grep '/last-image$'); do
    xfconf-query -c xfce4-desktop -p "$p" -s "$PNG" 2>/dev/null || true
  done
fi
echo "HOPEUP theme applied."
