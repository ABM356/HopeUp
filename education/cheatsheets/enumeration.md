# Cheatsheet — Enumeration & Scanning. Authorized targets only.
```bash
export TARGET=10.10.10.10
```
## Step 1 — all TCP ports fast, then deep on the open ones
```bash
nmap -p- --min-rate 2000 -T4 $TARGET -oA allports
ports=$(grep -oP '\d+/open' allports.gnmap | cut -d/ -f1 | paste -sd,)
nmap -sCV -p$ports $TARGET -oA services      # -sC scripts, -V versions
```
## Step 2 — UDP top ports
```bash
sudo nmap -sU --top-ports 50 $TARGET -oA udp
```
## Per-service enumeration (run the one that matches an open port)
**FTP 21**
```bash
nmap -p21 --script ftp-anon,ftp-syst $TARGET      # try anonymous:anonymous
```
**SSH 22**
```bash
nmap -p22 --script ssh2-enum-algos,ssh-auth-methods $TARGET
```
**SMB 139/445**
```bash
smbclient -L //$TARGET/ -N                        # null session list shares
enum4linux-ng -A $TARGET
nxc smb $TARGET -u '' -p '' --shares              # netexec
```
**HTTP/HTTPS 80/443**
```bash
whatweb http://$TARGET ; nikto -h http://$TARGET
feroxbuster -u http://$TARGET -w /usr/share/seclists/Discovery/Web-Content/raft-medium-directories.txt
```
**DNS 53**
```bash
dig axfr @$TARGET $DOMAIN                          # zone transfer
```
**SNMP 161/udp**
```bash
snmpwalk -v2c -c public $TARGET | head
```
**SMTP 25** — `nc $TARGET 25` then `VRFY root`
**LDAP 389** — `ldapsearch -x -H ldap://$TARGET -s base namingcontexts`
**MySQL 3306 / MSSQL 1433** — `mysql -h $TARGET -u root` / `impacket-mssqlclient user@$TARGET`
**RDP 3389** — `nxc rdp $TARGET -u user -p pass`

**Next:** `hopeup sheet exploitation`
