# Lab — OWASP Juice Shop (local, your own)
1. Run the deliberately-vulnerable app locally:
   ```bash
   docker run --rm -p 3001:3000 bkimminich/juice-shop
   # browse http://localhost:3001
   ```
2. Proxy your browser through Burp (127.0.0.1:8080) and explore the login flow.
3. Try a classic SQLi login bypass in the email field (your own lab app):
   ```
   ' OR 1=1--
   ```
4. Find a reflected XSS in the search box; confirm with a harmless payload:
   ```
   <iframe src="javascript:alert(1)">
   ```
5. For each: record repro steps + impact + the fix (parameterized queries, output encoding, access checks) in your engagement 03-FINDINGS.md.
**Done when:** you've documented 3 issues mapped to OWASP categories, each with a remediation.
