# Methodology checklist (A → Z)

Track each target through the phases. Tick as you go; evidence → ./evidence/.

## 1. Recon (passive)
- [ ] OSINT, domains/subdomains (amass, subfinder)
- [ ] Email/employee enum, breach data review
- [ ] Tech fingerprinting (whatweb)

## 2. Scanning & enumeration (active)
- [ ] Host discovery, port scan (nmap, masscan)
- [ ] Service/version enum, scripts (nmap -sCV)
- [ ] Web content discovery (ffuf, gobuster)
- [ ] Vuln scan (nuclei)

## 3. Exploitation (in scope only)
- [ ] Validate & exploit confirmed issues (manual first, metasploit where fit)
- [ ] Capture proof (screenshot + command log), minimal impact
- [ ] NO destructive actions

## 4. Post-exploitation
- [ ] Privilege context, loot of interest (proof-only), pivot paths mapped
- [ ] Persistence: document, do not leave artifacts behind

## 5. Reporting
- [ ] Each finding: title, severity (CVSS), affected asset, repro steps, evidence, impact, remediation
- [ ] Executive summary + risk narrative
- [ ] Build PDF: `hopeup report build`
- [ ] Cleanup: remove test accounts/files; confirm with client

## Blue / Purple notes
- Detections observed:
- What the SOC caught vs missed:
- Hardening recommendations:
