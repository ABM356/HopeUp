# Cheatsheet — Scripting glue (bash / python) for pentest workflows

## Bash: loop targets
```bash
while read -r host; do
  echo "== $host =="; nmap -sCV -oN "nmap-$host.txt" "$host"
done < targets.txt
```
## Python: quick port check (stdlib, no deps)
```python
import socket, sys
host = sys.argv[1]
for p in (22,80,443,445,3389):
    s = socket.socket(); s.settimeout(0.5)
    print(host, p, "open" if s.connect_ex((host,p))==0 else "closed")
    s.close()
```
Run: `python3 portcheck.py TARGET`

## Python: parse nmap XML to CSV
```python
import xml.etree.ElementTree as ET, csv, sys
root = ET.parse(sys.argv[1]).getroot()
w = csv.writer(sys.stdout)
for h in root.iter('host'):
    ip = h.find('address').get('addr')
    for p in h.iter('port'):
        st = p.find('state').get('state')
        if st=='open':
            svc = p.find('service')
            w.writerow([ip, p.get('portid'), svc.get('name') if svc is not None else ''])
```
