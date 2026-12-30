# Lab — Android static analysis (your own/authorized APK)
1. Decompile:
   ```bash
   apktool d your-app.apk -o app_src
   jadx -d app_java your-app.apk
   ```
2. Inspect the manifest for exported components & permissions:
   ```bash
   grep -E 'android:exported="true"|uses-permission' app_src/AndroidManifest.xml
   ```
3. Hunt for secrets:
   ```bash
   grep -rniE 'api[_-]?key|secret|password|token|http://' app_java | head
   ```
4. Map findings to OWASP MASVS and note fixes.
**Done when:** you've produced a findings note with at least manifest + secret review.
