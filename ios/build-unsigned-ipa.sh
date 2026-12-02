#!/usr/bin/env bash
# 在 macOS 上生成未签名 IPA（无需 Apple 开发者账号）
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v xcodebuild >/dev/null 2>&1; then
  echo "错误：需要 macOS + Xcode（App Store 免费安装即可）。"
  exit 1
fi
if ! command -v pod >/dev/null 2>&1; then
  echo "错误：需要 CocoaPods。安装：sudo gem install cocoapods"
  exit 1
fi

echo "1/4 安装依赖"
npm install

echo "2/4 同步网页资源"
npx cap sync ios

echo "3/4 安装 Pods"
( cd ios/App && pod install )

echo "4/4 编译（关闭签名）"
xcodebuild -workspace ios/App/App.xcworkspace -scheme App -configuration Release \
  -sdk iphoneos -derivedDataPath build \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" \
  ARCHS=arm64 ONLY_ACTIVE_ARCH=NO build

APP_PATH="build/Build/Products/Release-iphoneos/App.app"
if [ ! -d "$APP_PATH" ]; then
  echo "错误：未找到 $APP_PATH"
  exit 1
fi

rm -rf build/Payload build/千亿分之一-unsigned.ipa
mkdir -p build/Payload
cp -R "$APP_PATH" build/Payload/
( cd build && zip -qry "千亿分之一-unsigned.ipa" Payload )

echo ""
echo "完成：$(pwd)/build/千亿分之一-unsigned.ipa"
echo "用 Sideloadly / AltStore 以你的 Apple ID 签名后安装（免费账号有效期 7 天）。"
