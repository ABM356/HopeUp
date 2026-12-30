# Cheatsheet — OSINT (passive recon). Authorized use only.
```bash
export DOMAIN=example.com
```
## Domain & infra
```bash
whois $DOMAIN; dig +short $DOMAIN mx; dig +short txt $DOMAIN
curl -s "https://crt.sh/?q=%25.$DOMAIN&output=json" | jq -r '.[].name_value' | sort -u
subfinder -d $DOMAIN -silent | httpx -silent -title -status-code -tech-detect
```
## People / emails (authorized phishing assessments)
```bash
theHarvester -d $DOMAIN -b bing,crtsh,duckduckgo
```
## Google dorks (paste in browser)
```
site:$DOMAIN -www            filetype:pdf site:$DOMAIN
intitle:"index of" site:$DOMAIN    inurl:admin site:$DOMAIN
```
## Breach / exposure awareness
Check whether corporate emails appear in known breach datasets (for defensive notification).
Always record the source of every finding for the report.
