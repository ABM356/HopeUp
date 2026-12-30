# Cheatsheet — The A→Z Methodology (authorized testing only)

> Set your target once; every sheet reuses it.
```bash
export TARGET=10.10.10.10        # IP you are AUTHORIZED to test
export DOMAIN=example.com        # in-scope domain
export LHOST=10.10.14.5          # your attacker IP (tun0)
mkdir -p loot && cd loot
```

**The pipeline — do them in order:**
1. **Recon** — find assets & attack surface  → `hopeup sheet recon`
2. **Enumeration & scanning** — ports, services, versions → `hopeup sheet enumeration`
3. **Exploitation** — get your first foothold → `hopeup sheet exploitation`
4. **Post-exploitation** — stabilise, situational awareness, loot → `hopeup sheet post-exploitation`
5. **Privilege escalation** — user → root/SYSTEM → `hopeup sheet privesc-linux` / `privesc-windows`
6. **Lateral movement / pivoting** (if a network) → `hopeup sheet pivoting`
7. **Reporting** — write it up with evidence & CVSS → `hopeup sheet reporting`

Golden rules: stay in scope, log every command (`script engagement.log`), screenshot proof, never test what you are not authorized to.
