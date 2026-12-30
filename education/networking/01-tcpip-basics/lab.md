# Lab — TCP/IP basics

Learn how hosts find and talk to each other.

## Your tasks
1. Show your IP and routes: `ip a`, `ip route`.
2. Resolve a domain and its mail servers: `dig +short example.com`, `dig +short mx example.com`.
3. Check if a TCP port is open: `nc -vz example.com 443`.
4. Trace the path to a host: `traceroute example.com` (or `mtr`).
5. Write 3 sentences on the difference between TCP and UDP.

## Tips
- Pipe any tool output through `hopeup hl` to highlight findings.
- Ask the AI pane for help: `hopeup ai-pane` then type your question.
- Only run these against lab targets or systems you are authorized to test.
