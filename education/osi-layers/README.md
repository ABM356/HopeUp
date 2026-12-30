# Reference — Testing across all 7 OSI layers
A map of what to test at each layer and the HOPEUP tools for it. Authorized scope only.

| Layer | What | Tools / checks |
|------:|------|----------------|
| 7 Application | Web/API/app logic | `hopeup webaudit`, burpsuite, nuclei, sqlmap, OWASP Top 10 |
| 6 Presentation | TLS, encoding, certs | testssl.sh, openssl, cert transparency (crt.sh) |
| 5 Session | Auth, tokens, session mgmt | session fixation, JWT review, cookie flags |
| 4 Transport | TCP/UDP, ports, services | nmap -sCV, masscan, firewall/segmentation checks |
| 3 Network | Routing, IP, ICMP | traceroute, responder, arp/dns spoofing (lab) |
| 2 Data link | Switching, VLANs, MAC | macchanger, VLAN hopping (lab), ARP analysis |
| 1 Physical | Cabling, hardware, access | hardware-physical track, RF/wireless, device audit |

Use this as the backbone of a full-stack assessment: don't stop at layer 7.
