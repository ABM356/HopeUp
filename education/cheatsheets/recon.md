# Cheatsheet — Reconnaissance (passive → active). Authorized targets only.
```bash
export DOMAIN=example.com
```
## 1. Passive (no packets to target)
```bash
whois $DOMAIN
dig +short $DOMAIN ; dig +short mx $DOMAIN ; dig +short txt $DOMAIN
curl -s "https://crt.sh/?q=%25.$DOMAIN&output=json" | jq -r '.[].name_value' | sort -u   # certs → subdomains
```
Google dorks (paste in browser):
```
site:$DOMAIN -www          |  filetype:pdf site:$DOMAIN
intitle:"index of" site:$DOMAIN  |  inurl:admin site:$DOMAIN
```
## 2. Subdomain discovery
```bash
subfinder -d $DOMAIN -silent | tee subs.txt
amass enum -passive -d $DOMAIN | tee -a subs.txt
sort -u subs.txt -o subs.txt ; wc -l subs.txt
```
## 3. Which subdomains are alive
```bash
cat subs.txt | httpx -silent -status-code -title -tech-detect | tee live.txt
```
## 4. Fingerprint the tech
```bash
whatweb -a 3 https://$DOMAIN
```
## 5. People / emails (OSINT, for authorized phishing assessments)
```bash
theHarvester -d $DOMAIN -b bing,crtsh,duckduckgo
```
**Next:** `hopeup sheet enumeration`
