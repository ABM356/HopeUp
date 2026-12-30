# Cheatsheet — Scanning & enumeration

## Fast then deep (nmap)
```bash
nmap -p- --min-rate 2000 -T4 TARGET -oA scan-allports
nmap -sCV -p$(cut -d/ -f1 scan-allports.gnmap | grep -oP '\d+/open' | paste -sd,) TARGET -oA scan-services
```
## Mass scan a range (your scope only)
```bash
sudo masscan 10.0.0.0/24 -p1-65535 --rate 1000 -oG masscan.gnmap
```
## UDP top ports
```bash
sudo nmap -sU --top-ports 50 TARGET -oA scan-udp
```
