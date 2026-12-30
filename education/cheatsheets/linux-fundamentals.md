# Cheatsheet — Linux Fundamentals for Security. Copy-paste friendly.
## Orientation
```bash
pwd; whoami; id; hostname; uname -a; cat /etc/os-release
ls -la; cd /path; file /bin/ls; stat file
```
## Files, permissions, ownership
```bash
chmod 640 f        # r=4 w=2 x=1  (owner/group/other)
chown user:group f
find / -perm -4000 -type f 2>/dev/null   # SUID (privesc hunting)
getfacl f; setfacl -m u:bob:r f
```
## Searching (your best friend)
```bash
grep -rniE 'password|secret|api[_-]?key' /etc /var/www 2>/dev/null
find / -name "*.conf" -mtime -7 2>/dev/null
locate nginx.conf; which nmap; type cd
```
## Processes, services, scheduling
```bash
ps aux; top -b -n1 | head; kill -9 PID
systemctl status ssh; systemctl list-units --type=service
crontab -l; cat /etc/crontab; ls -la /etc/cron.*
```
## Networking
```bash
ip a; ip route; ss -tulpn; netstat -tulpn
curl -s ifconfig.me; dig +short example.com; nc -vz host 22
```
## Users & privileges
```bash
cat /etc/passwd | grep -v nologin; sudo -l; su - user
```
## Text processing (parse tool output)
```bash
cat f | grep X | awk '{print $2}' | sort | uniq -c | sort -rn
sed -n '10,20p' f; cut -d: -f1 /etc/passwd; tr ',' '\n' < f
```
## Packages (Kali/Debian)
```bash
sudo apt update && sudo apt install -y nmap; dpkg -l | grep nmap
```
