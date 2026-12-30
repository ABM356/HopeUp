# Cheatsheet — Mobile App Testing (own/authorized apps).
## Android static
```bash
apktool d app.apk -o src
grep -rniE 'http://|https://|api[_-]?key|secret|token' src | head
cat src/AndroidManifest.xml | grep -i 'permission\|exported'
# look in: res/values/strings.xml, assets/, smali/ for hardcoded secrets
```
## Android dynamic (emulator you control)
```bash
adb devices; adb install app.apk; adb logcat | grep -i $PACKAGE
adb shell run-as $PACKAGE ls -la /data/data/$PACKAGE   # local storage
```
## iOS (jailbroken test device / authorized)
```bash
# inspect the .ipa: unzip, check Info.plist, embedded.mobileprovision, binary strings
unzip app.ipa -d ipa; strings ipa/Payload/*.app/<binary> | grep -iE 'http|key' | head
```
Only test apps you own or are explicitly authorized to assess.
