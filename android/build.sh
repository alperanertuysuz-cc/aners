#!/bin/bash
# Topyekûn APK derleyici — Android SDK build-tools ile, gradle'sız
set -e
cd "$(dirname "$0")"
SDK=${ANDROID_SDK:-/home/claude/android-sdk}; BT=$SDK/build-tools/34.0.0; JAR=$SDK/platforms/android-34/android.jar
KS=${KEYSTORE:-/home/claude/cephe/keys/topyekun.jks}
rm -rf out && mkdir -p out/obj out/dex assets/www
rm -rf assets/www/* && for f in index.html data.js core.js render.js ui.js flags.webp icon-192.png icon-180.png manifest.webmanifest ../web/*.woff2; do cp ../web/$(basename $f) assets/www/; done
$BT/aapt2 compile --dir res -o out/res.zip
$BT/aapt2 link -o out/base.apk -I $JAR --manifest AndroidManifest.xml -A assets out/res.zip --java out/gen --min-sdk-version 23 --target-sdk-version 34 --version-code 10 --version-name 3.3
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -classpath $JAR -d out/obj $(find src out/gen -name '*.java') 2>&1 | grep -v -E "warning|^Note|^Picked up|^[0-9]+ warning" || true
$BT/d8 --release --min-api 23 --lib $JAR --output out/dex $(find out/obj -name '*.class')
(cd out/dex && zip -q -j ../base.apk classes.dex)
$BT/zipalign -f -p 4 out/base.apk out/aligned.apk
if [ ! -f "$KS" ]; then mkdir -p "$(dirname "$KS")"; keytool -genkeypair -keystore "$KS" -storepass topyekun -keypass topyekun -alias topyekun -keyalg RSA -keysize 2048 -validity 10950 -dname "CN=Topyekun, O=Aners, C=TR" 2>/dev/null; fi
$BT/apksigner sign --ks "$KS" --ks-pass pass:topyekun --key-pass pass:topyekun --out out/topyekun.apk out/aligned.apk
$BT/apksigner verify --verbose out/topyekun.apk | head -5
ls -la out/topyekun.apk
