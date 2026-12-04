# 千亿分之一 · 1 in 100 Billion（手机版）

从地球历史上出现过的约一千亿人里，随机抽一个人，做成一张卡。

这是 [100bcards.com](https://100bcards.com/) 的 Android / iOS 离线版：网页层与原版一致（卡面、稀有度、动画、文案都来自原版），外面套一层原生 WebView 壳，并针对手机补了操作与性能上的改动。

## 当前版本 1.5.1

这一版改的是礼物码。

- **可设兑换次数**：生成时选 1 / 3 / 5 / 10 / 不限，兑到上限才拒绝，提示里带剩余次数。
- **同一个礼包可以生成多份**：每次生成都带新的随机因子，内容相同也是不同的码。
- **重复兑换会累加**：自定义礼包再兑一次不再占新槽位，直接加到同一个包上。
- **旧码兼容**：1.5.0 发出去的码仍能兑，按 1 次计。

工坊同步升到 1.0.1，配包页多了次数选择，日志与导出也会记下次数。

历史改动见 [Releases](https://github.com/dkx8x4m5sb-art/billion-cards/releases)。

## 特点

- **完全离线**：字体、图标、卡面全部在包内，运行时不发任何网络请求。Android 端连 `INTERNET` 权限都没有声明。
- **开卡可跳过**：撕包和卡片演出进行中轻触屏幕即可跳过；多张包底部有「≫」按钮，一键收掉余下所有卡。
- **连开**：卡包库存 ≥2 时出现「连开」，一次最多 10 包、24 张，直接出结果网格。过程中出了 SR 及以上，会先播那张卡的演出。
- **礼物码**：可以送整包，也可以送指定的几张卡；生成时可设兑换次数。
- **礼物工坊**：独立 App，用来配包、搜人、生成礼物码、导出记录。

## 两个 App

| App | 用途 | 包名 |
|---|---|---|
| 千亿分之一 | 游戏本体 | `com.billion.cards` |
| 礼物工坊 | 生成礼物码 | `com.billion.gift` |

两个 App 共用同一份网页代码与人物数据，所以礼物码里的每一张卡都能在游戏里被准确重建。

## 安装

安装包在 [Releases](https://github.com/dkx8x4m5sb-art/billion-cards/releases) 里，每一版提供：

| 文件 | 平台 | 说明 |
|---|---|---|
| `billion-cards-1.5.1.apk` | Android | 游戏本体，直接安装 |
| `billion-cards-1.5.1-unsigned.ipa` | iOS | 未签名，需自签 |
| `gift-studio-1.0.1.apk` | Android | 生成礼物码 |
| `gift-studio-1.0.1-unsigned.ipa` | iOS | 未签名，需自签 |
| `billion-cards-1.5.1-source.zip` | — | 源码 |

iOS 的包没有签名，用 AltStore、Sideloadly 或自己的开发者证书安装。Android 需要在系统里允许安装未知来源应用。

## 礼物码

**兑换**：游戏首页右下角「关于」（感叹号）→ 礼物码 → 粘贴。

**生成**：打开礼物工坊，二选一：

- 标准包：选包类型、张数（1/3/5/10）、可兑换次数（1/3/5/10/不限）；
- 自定义包：搜人名加入清单，逐张调年龄，最多 24 张。

填好礼包名与留言后点「生成礼物码」，复制发出去即可。

几点说明：

- 每次生成都会带新的随机因子，**同样的内容也会得到不同的码**，同一个礼包可以生成多份分开发。
- 兑换次数按**设备**计算。应用完全离线，没有服务器统计别处用了几次，所以「3 次」指每台设备各 3 次。
- 1.5.0 的旧码仍能兑换，按 1 次计。
- 礼物码只能防手误和随手篡改，不能防逆向——密钥和数据都在客户端。
- 礼物包不参与抽卡，不推进也不重置保底。

## 构建

```bash
# Android（无需 Gradle，需 ANDROID_HOME 指向 SDK）
cd android && bash build.sh          # 千亿分之一-v1.5.1.apk
cd android-gift && bash build.sh     # 礼物工坊-v1.0.1.apk（构建时注入工坊标记）

# iOS（未签名 IPA，需要 macOS + Xcode）
# 由 .github/workflows/ios.yml 在 macos-15-intel 上构建
```

| | 版本 | 包名 |
|---|---|---|
| 游戏 Android | versionCode 13 / 1.5.1 | `com.billion.cards` |
| 游戏 iOS | build 13 / 1.5.1 | `com.billion.cards` |
| 工坊 Android | versionCode 2 / 1.0.1 | `com.billion.gift` |
| 工坊 iOS | build 2 / 1.0.1 | `com.billion.gift` |

## 目录

```
www/index.html      原版单文件应用 + 手机端补丁（游戏与工坊共用）
www/studio.js       礼物工坊界面，仅 __APP_MODE="studio" 时挂载
android/            游戏的原生 WebView 壳
android-gift/       工坊的壳，同一套脚本，换包名与启动标记
ios/                Capacitor 6 工程与未签名 IPA 构建流程
```

## 说明

原版是供娱乐的开源项目，本项目仅做手机端移植，不盈利。隐私政策见 App 内「关于 → 隐私政策」，联系方式：`noreply.furina@gmail.com`。
