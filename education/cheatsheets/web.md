# Cheatsheet — Web app testing & bug bounty

## Content discovery
```bash
ffuf -u https://TARGET/FUZZ -w /usr/share/seclists/Discovery/Web-Content/raft-medium-directories.txt -mc 200,204,301,302,307,401,403
gobuster dir -u https://TARGET -w /usr/share/seclists/Discovery/Web-Content/common.txt -t 40
```
## Templated vuln scan
```bash
nuclei -u https://TARGET -severity low,medium,high,critical
```
## Params & injection (authorized)
```bash
sqlmap -u "https://TARGET/item?id=1" --batch --level 2 --risk 2
```
## Note findings straight into the engagement log
```bash
hopeup engage scope   # confirm you're in scope first
```
