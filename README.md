# 千亿分之一 · 1 in 100 Billion（手机版）

把 [100bcards.com](https://100bcards.com/) 的单文件网页应用装进原生壳，Android / iOS 双端运行。
网页层保持原版 1:1（卡面、卡包、动画、文案全部来自原版），只做手机端必要的四处改动：

1. 补 `viewport-fit=cover`，让原版已经写好的 `env(safe-area-inset-*)` 真正生效；
2. 去掉 Google Tag Manager，换成空壳 `gtag`，避免离线时请求外部脚本；
3. 注入少量壳层样式（禁长按菜单/选中、禁用回弹、底部安全区）与站内绝对路径拦截；
4. 新增「轻触跳过」与帧率/离线的针对性优化（见下）。

## 离线

- 所有资源都在包内：字体是 base64 内联，卡面与图标是 canvas 运行时绘制，页面没有任何 `fetch` / `XHR` / CDN 依赖。
- Android 清单**不声明任何权限**（含 `INTERNET`），WebView 另显式 `setBlockNetworkLoads(true)`，物理上不可能联网。
- iOS 同样不发起网络请求；卡片里的「来源」链接在离线时会提示“离线状态 · 来源链接需联网”，不再跳白页。

## 打断开卡动画

- 撕包动画进行中轻触屏幕：立刻跳到卡片。
- 卡片演出（R / SR / SSR / UR，最长约 10 秒）进行中轻触屏幕：立刻定格到最终卡面，按钮同时可用。
- 跳过只结束演出，不会误触“下一张/下一包”（点击会被 420ms 护栏吞掉）。
- 演出期间底部浮出「轻触跳过 / Tap to skip」药丸提示，跳过或演出结束后消失。
  药丸挂在 `body` 顶层而非结果页内：结果页入场动画会给 `#resultView` 加 `transform`，若留在视图内，`position:fixed` 会退化成相对该容器定位，正好落到「下一包」按钮上被完全遮住（1.4.1 修复）。淡入延迟同时从 0.5s 压到 0.06s，因为可跳过的演出窗口本身只有 0.5s 左右，原来的延迟让提示还没亮起来演出就结束了。

## 多卡包逐张浏览

一包 3 张 / 5 张 / 10 张时，卡片逐张翻开，底部按钮显示「下一张」并在下方标出 `1 / 5` 进度点。

- 「下一张」左侧隔出独立一格 `52×52` 的 **「≫」跳过按钮**，右上角角标是**剩余张数**；点一次收掉余下所有卡，直接回首页。
- 跳过只是结束浏览，不改变任何结算：概率、UR 保底、包保底、奖杯、经验、图鉴去重都在 `resolvePack()` 开包那一刻完成，剩余卡此时已入库。
- 翻到最后一张时跳过按钮自动收起，「下一张」变回「下一包」，底部按钮回到满宽。
- 单张包不显示该按钮。

## 一键连开

任意卡包库存 ≥2 时，卡包下方出现「连开 ×N」按钮：一次最多 10 包（同时按张数封顶 24 张，所以 10 张包一次开 2 包），不播演出，直接结算并弹出结果网格（缩略图 / 稀有度 / NEW 标记 / 最高稀有度统计），可连续「再连开」直到开完。

**出了 SR 及以上**时，先按原版流程播放那张最高稀有度卡的开卡演出（可轻触跳过），底部按钮变成「查看全部 N 张」，点它才会回到首页并弹出结果面板。阈值是 `BATCH_REVEAL_TIER`（默认 2 = SR）：R 在低等级约占 15%~20%，按 R 触发几乎每批都会被打断。

- 每包仍然走一遍完整结算（`resolvePack`）：概率、UR 保底、卡包保底、奖杯计数、经验与等级、图鉴去重全部与单开一致；
- 批量期间的存档写入合并为一次（`batchHold`），避免十几次 `localStorage` 写入造成掉帧；
- 连开不改变抽取顺序与随机数序列，单开与连开的期望产出相同；
- 多张包（10 张/包）、名人包、前世/同名包不参与连开，保留原本的演出。

## 流畅度

- 移除原版两处人为限帧：特效层 `30ms` 节流（约 33fps）与首页卡包 `40ms` 节流（约 25fps），动画统一跟随 `requestAnimationFrame`，即设备当前刷新率。
- 特效画布改用 `{desynchronized:true}` 上下文，绕过合成队列，降低一帧延迟。
- Android：WebView 渲染进程设为 `RENDERER_PRIORITY_IMPORTANT`；窗口按 `Display.getSupportedModes()` 选择最高刷新率并锁定该显示模式（90/120/144Hz 机型不再被系统压在 60Hz）。
- iOS：`Info.plist` 增加 `CADisableMinimumFrameDurationOnPhone`，解锁 ProMotion 120Hz；动画本身走 transform/opacity，由合成线程执行。

## 构建

```bash
# Android（无需 Gradle，需 ANDROID_HOME 指向 SDK）
cd android && bash build.sh          # 产出 千亿分之一-v1.4.0.apk

# iOS（未签名 IPA，需要 macOS + Xcode）
# 推送到 port 分支后由 .github/workflows/ios.yml 在 macos-15-intel 上构建
```

版本：Android `versionCode 7 / 1.4.0`，iOS `CURRENT_PROJECT_VERSION 7 / MARKETING_VERSION 1.4.0`，包名 `com.billion.cards`。

## 目录

```
www/index.html      原版单文件应用 + 手机端补丁
android/            原生 WebView 壳（aapt2 + javac + d8 + apksigner）
ios/                Capacitor 6 工程 + 未签名 IPA 构建流程
```
