# Cheatsheet — Networking & TCP/IP for Security.
```bash
export TARGET=10.10.10.10
```
## My addressing
```bash
ip a; ip route; cat /etc/resolv.conf
```
## Reachability & ports
```bash
ping -c1 $TARGET; traceroute $TARGET
nc -vz $TARGET 22; nmap -p- --min-rate 2000 $TARGET -oA ports
```
## Common ports to remember
```
21 FTP  22 SSH  23 Telnet  25 SMTP  53 DNS  80/443 HTTP(S)
88 Kerberos  110 POP3  111 RPC  135/139/445 SMB/RPC  143 IMAP
161 SNMP  389/636 LDAP(S)  1433 MSSQL  3306 MySQL  3389 RDP  5985 WinRM
```
## DNS
```bash
dig +short example.com; dig axfr @$TARGET example.com   # zone transfer
nslookup example.com
```
## Capture & analyse
```bash
sudo tcpdump -i eth0 -w cap.pcap host $TARGET
tshark -r cap.pcap -Y "http.request" -T fields -e http.host -e http.request.uri
# Wireshark filters: http  |  tcp.port==445  |  ip.addr==10.10.10.10
```
