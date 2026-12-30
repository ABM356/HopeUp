# Cheatsheet — Wireless (YOUR OWN network / authorized lab only)

## Monitor mode
```bash
sudo airmon-ng start wlan0
```
## Survey
```bash
sudo airodump-ng wlan0mon
```
## Capture a WPA handshake on your AP, then audit it offline
```bash
sudo airodump-ng -c <CH> --bssid <YOUR_BSSID> -w cap wlan0mon
aircrack-ng cap-01.cap -w /usr/share/wordlists/rockyou.txt
```
## Convert for hashcat
```bash
hcxpcapngtool -o hash.hc22000 cap-01.cap
hashcat -m 22000 hash.hc22000 /usr/share/wordlists/rockyou.txt
```
