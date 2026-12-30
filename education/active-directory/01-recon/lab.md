# Lab — AD recon (lab domain only)
1. Enumerate from a domain context (your lab creds):
   ```bash
   netexec smb DC_IP -u user -p pass --users --shares
   ```
2. Collect BloodHound data:
   ```bash
   netexec ldap DC_IP -u user -p pass --bloodhound --collection All -c All 2>/dev/null \
     || bloodhound-python -u user -p pass -d lab.local -ns DC_IP -c All
   ```
3. Import into BloodHound and review "shortest path to Domain Admins".
4. Document misconfigs (Kerberoastable accounts, ACL abuse, delegation) + fixes.
**Done when:** you have BloodHound data and a written attack-path summary for the lab.
