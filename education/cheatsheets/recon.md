# Cheatsheet — Recon (passive → active). Authorized targets only.

## Subdomains
```bash
subfinder -d example.com -silent | tee subs.txt
amass enum -passive -d example.com | tee -a subs.txt
sort -u subs.txt -o subs.txt
```
## Live hosts
```bash
cat subs.txt | httpx -silent -status-code -title | tee live.txt
```
## Tech fingerprint
```bash
whatweb -a 3 https://example.com
```
## DNS
```bash
dig +short example.com ; dig +short mx example.com
host -t txt example.com
```
