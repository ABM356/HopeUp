// HOPEUP Firefox profile — privacy-leaning defaults for security research.
// Copy into a Firefox profile dir (about:profiles) as user.js.
user_pref("browser.startup.homepage", "file:///opt/hopeup/browser/home.html");
user_pref("privacy.resistFingerprinting", true);
user_pref("privacy.trackingprotection.enabled", true);
user_pref("network.cookie.cookieBehavior", 1);
user_pref("dom.security.https_only_mode", true);
user_pref("browser.urlbar.suggest.quicksuggest.sponsored", false);
user_pref("datareporting.healthreport.uploadEnabled", false);
user_pref("toolkit.telemetry.enabled", false);
// Dark theme
user_pref("ui.systemUsesDarkTheme", 1);
user_pref("browser.theme.content-theme", 0);
