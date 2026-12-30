#!/usr/bin/env bash
# HOPEUP report builder — turns engagement markdown into a submittable report.
# Tries PDF engines in order; always produces at least an HTML report.
# Usage: hopeup report build [engagement-dir]
set -euo pipefail
DIR="${1:?engagement directory}"
[ -d "$DIR" ] || { echo "No such engagement: $DIR"; exit 1; }
SELF="$(cd "$(dirname "$0")" && pwd)"
STAMP="$(date +%Y%m%d)"

command -v pandoc >/dev/null || { echo "pandoc missing (apt install pandoc)"; exit 1; }

# Wrap severity words in colored spans for the HTML report.
colorize_html(){
  perl -0777 -pi -e '
    s{\bCritical\b}{<span style="color:#fff;background:#d12d2d;padding:1px 6px;border-radius:4px">Critical</span>}g;
    s{\bHigh\b}{<span style="color:#b24a00;font-weight:700">High</span>}g;
    s{\bMedium\b}{<span style="color:#8a6d00;font-weight:700">Medium</span>}g;
    s{\bLow\b}{<span style="color:#1f7a3f;font-weight:700">Low</span>}g;
  ' "$1" 2>/dev/null || true
}

MD=$(mktemp --suffix=.md)
{
  cat "$SELF/cover.md"; echo; echo '\newpage'; echo
  for f in 00-EXEC-SUMMARY.md 00b-TECHNICAL-SUMMARY.md 01-SCOPE.md 02-METHODOLOGY.md 03-FINDINGS.md; do
    [ -f "$DIR/$f" ] && { cat "$DIR/$f"; echo; echo '\newpage'; echo; }
  done
} > "$MD"

common=(--toc --toc-depth=2 -V colorlinks=true -V linkcolor=teal --metadata title="Penetration Test Report")

if command -v xelatex >/dev/null; then
  OUT="$DIR/HOPEUP-Pentest-Report-$STAMP.pdf"
  pandoc "$MD" -o "$OUT" --pdf-engine=xelatex -V geometry:margin=1in \
    -V mainfont="DejaVu Sans" -V monofont="DejaVu Sans Mono" "${common[@]}"
elif command -v pdflatex >/dev/null; then
  OUT="$DIR/HOPEUP-Pentest-Report-$STAMP.pdf"
  pandoc "$MD" -o "$OUT" --pdf-engine=pdflatex -V geometry:margin=1in "${common[@]}"
elif command -v weasyprint >/dev/null; then
  OUT="$DIR/HOPEUP-Pentest-Report-$STAMP.pdf"
  pandoc "$MD" -o "$OUT" --pdf-engine=weasyprint --css="$SELF/report.css" "${common[@]}"
else
  OUT="$DIR/HOPEUP-Pentest-Report-$STAMP.html"
  pandoc "$MD" -o "$OUT" --embed-resources --standalone --css="$SELF/report.css" "${common[@]}"
  echo "No PDF engine found — wrote HTML (install texlive-xetex or weasyprint for PDF)."
  colorize_html "$OUT"
fi

echo "Report written: $OUT"
rm -f "$MD"
