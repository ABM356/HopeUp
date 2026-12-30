# Lab — OSINT footprinting

Map an authorized target's public surface.

## Your tasks
1. Enumerate subdomains: `subfinder -d <target> -silent | tee subs.txt`.
2. Pull certificate names from crt.sh for the domain.
3. Check the Wayback Machine for old endpoints.
4. Summarize the exposed surface in 5 bullet points.

## Tips
- Pipe any tool output through `hopeup hl` to highlight findings.
- Ask the AI pane for help: `hopeup ai-pane` then type your question.
- Only run these against lab targets or systems you are authorized to test.
