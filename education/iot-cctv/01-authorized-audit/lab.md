# Lab — audit cameras/IoT on YOUR network
Confirm scope first: `hopeup engage scope`. Use only your own/authorized ranges.
1. Discover devices and common camera/IoT ports on your LAN:
   ```bash
   export NET=192.168.1.0/24      # your own network
   nmap -p 80,443,554,8000,8080,8443,37777,34567 --open $NET -oA iot
   ```
2. Fingerprint web interfaces:
   ```bash
   for ip in $(grep -oP '\d+\.\d+\.\d+\.\d+(?=.*open)' iot.gnmap | sort -u); do
     echo "== $ip =="; whatweb -a1 "http://$ip" 2>/dev/null | head -1
   done
   ```
3. Check for RTSP streams exposed WITHOUT auth on your own cameras (verify, don't harvest):
   ```bash
   nmap -p554 --script rtsp-url-brute $NET -oN rtsp.txt   # your devices only
   ```
4. For each device, record: model/firmware, exposure, default-cred risk, and the fix
   (network segmentation, firmware update, credential rotation, remove internet exposure).
**Done when:** you have an inventory + a remediation table for your in-scope devices.
