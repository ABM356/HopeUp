# Cheatsheet — SOC / Blue Team (detect & respond).
## Triage mindset — for every alert answer:
who · what · when · from where · how many · is it normal?
## Linux log hunting
```bash
grep -i "failed password" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -rn
journalctl -u ssh --since "1 hour ago" | grep -i "invalid user"
last -20; lastb -20                 # logins / bad logins
tail -f /var/log/syslog | grep -i error
```
## Windows event IDs to know
```
4624 logon  4625 failed logon  4672 admin logon  4688 process create
4720 user created  4728 added to group  7045 new service  1102 log cleared
```
```powershell
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625} -MaxEvents 20
Get-WinEvent -FilterHashtable @{LogName='Security';Id=4688} | ? {$_.Message -match 'powershell'}
```
## Network / packet monitoring
```bash
sudo tcpdump -i any -n 'tcp[tcpflags] & tcp-syn != 0' | head   # connection attempts
ss -tunap; netstat -ano                                        # live connections
# Wireshark: follow TCP stream, filter dns / http / smb
```
## Map to MITRE ATT&CK
Note the technique ID (e.g. T1110 brute force, T1059 command interpreter) in every ticket.
## IR playbook (PICERL)
Prepare → Identify → Contain → Eradicate → Recover → Lessons learned. Keep a timeline + evidence for every step.
