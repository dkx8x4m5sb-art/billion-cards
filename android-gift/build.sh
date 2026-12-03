#!/usr/bin/env bash
# 构建 Android APK（无需 Gradle）
set -e
SDK="${ANDROID_HOME:-/root/android-sdk}"
BT="$SDK/build-tools/34.0.0"
PLATFORM="$SDK/platforms/android-34/android.jar"
APK_NAME="礼物工坊-v1.0.0.apk"

rm -rf build
mkdir -p build/gen build/classes build/dex

echo "0/6 同步网页资源"
rm -rf assets/www && mkdir -p assets && cp -R ../www assets/www
# 工坊包以编辑器模式启动：与游戏共用同一份 index.html，只多一行启动标记
python3 - <<'PYEOF'
path = 'assets/www/index.html'
html = open(path, encoding='utf-8').read()
marker = '<script>window.__APP_MODE="studio";</script>\n'
tag = '<script src="studio.js"></script>'
assert html.count(tag) == 1 and '__APP_MODE' not in html
open(path, 'w', encoding='utf-8').write(html.replace(tag, marker + tag))
print('studio mode injected')
PYEOF

echo "1/6 编译资源"
"$BT/aapt2" compile --dir res -o build/res.zip

echo "2/6 链接资源与 assets"
"$BT/aapt2" link -o build/base.apk -I "$PLATFORM" \
  --manifest AndroidManifest.xml -R build/res.zip -A assets \
  --java build/gen --auto-add-overlay

echo "3/6 编译 Java"
javac -source 1.8 -target 1.8 -encoding UTF-8 -bootclasspath "$PLATFORM" \
  -classpath "$PLATFORM" -d build/classes \
  $(find src build/gen -name "*.java")

echo "4/6 dex"
"$BT/d8" --lib "$PLATFORM" --min-api 24 --output build/dex $(find build/classes -name "*.class")

echo "5/6 打包"
cp build/base.apk build/app-unsigned.apk
( cd build && zip -q -j app-unsigned.apk dex/classes.dex )
"$BT/zipalign" -f 4 build/app-unsigned.apk build/app-aligned.apk

echo "6/6 签名"
KS="keystore/billion.keystore"
KS_PASS="${KS_PASS:-billion123}"
if [ ! -f "$KS" ]; then
  echo "    未找到 keystore，正在生成自用签名…"
  mkdir -p keystore
  keytool -genkeypair -v -keystore "$KS" -alias billion \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -dname "CN=Billion Cards, OU=Self, O=Self, L=NA, S=NA, C=CN" >/dev/null 2>&1
fi
"$BT/apksigner" sign --ks "$KS" --ks-pass "pass:$KS_PASS" \
  --key-pass "pass:$KS_PASS" --ks-key-alias billion \
  --out "$APK_NAME" build/app-aligned.apk
"$BT/apksigner" verify --verbose "$APK_NAME" | head -5
ls -lh "$APK_NAME"
