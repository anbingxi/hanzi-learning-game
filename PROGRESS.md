# PROGRESS.md

## 2026-07-28 状态：APK 已出、模拟器实测通过核心流程

- [x] 数据管线：level{1,2,3}.json（3500/3000/1605 字，拼音+组词），verify 通过
- [x] 纯逻辑测试 28/28（tools/test-core.mjs，npx tsx 跑）
- [x] Cocos Creator 3.8.8 安装（D:\cocos\editors\3.8.8，直链 zip 免 Dashboard；CLI 必须 --disable-gpu --disable-gpu-compositing --no-sandbox）
- [x] CLI 构建链路通：Creator build（SDK/NDK/JDK 路径必须写在 buildConfig_android.json 的 packages.android）→ tools/patch-native.ps1 → gradlew assembleDebug
- [x] APK：game\build\android\proj\build\hanzi-planet\outputs\apk\debug\hanzi-planet-debug.apk（26MB）
- [x] LDPlayer9（emulator-5554，Android 9 x86_64，用 D:\leidian\LDPlayer9\adb.exe）安装成功、零崩溃
- [x] 实测通过：首页（美术齐）→ 绿芽星地图（350关/15页/锁定逻辑）→ 第1关认字卡（字/拼音/组词/变调正确）→ 闯关 10 题（拼音气球+组词补天混合）→ 10/10 三星 → +30★
- [x] 修复①：动态节点 layer 需设 UI_2D（默认 DEFAULT 层 UI 相机不可见，首包全黑根因）
- [x] 修复②：ScreenManager 返回改为按 builder 重建（隐藏节点复用导致数据陈旧 + 原生端 Graphics 丢几何）
- [x] 修复③：听音题干扰项排除同音字；SpeechBridge 去 androidx 依赖

## 模拟器实测验收（2026-07-28，全程截图确认）

1. ✅ 新档→绿芽星→第1关认字卡→闯关 10/10 三星→+30★→第2关解锁
2. ✅ 错字本：答错「力」入册（首页气泡+计数）→ 连对 3 次消除（空册彩蛋页）
3. ✅ 每日练习：错字+复习+新字混合 10 题 → 10/10 双倍 +60★ → 签到🔥1天 → 按钮变「已完成」防重复
4. 🟡 语音：TTS/ASR 缺失时降级路径正确（🎤隐藏、跟读题不出、听音题保留🔊按钮）；全功能待模拟器装谷歌语音（见待办）
5. ✅ 杀进程+重装 APK 存档完整（★/宠物等级/进度/签到均在）
6. ✅ APK 装 LDPlayer9（Android 9 x86_64）零崩溃，60FPS，无网可玩
- 宠物养成：30食物/级，实测 Lv.1→3；评分页：进度条/近7天正确率96%/已接触20字 ✓

## 2026-07-28 语音方案改内嵌（用户拍板）

- 内嵌 sherpa-onnx v1.13.4（AAR 放 game/native-src/libs，app/libs 由 gradle fileTree 自动引入）
- TTS：vits-icefall-zh-aishell3（去掉 180MB rule.far，只留小 fst，~32MB）；ASR：streaming-zipformer-small-ctc-zh-int8（~26MB）；模型在 game/native-src/sherpa-assets → patch 复制到 app/sherpa-assets（gradle assets.srcDir）
- SpeechBridge.java 双引擎：embedded 默认（OfflineTts+AudioTrack / AudioRecord+OnlineRecognizer 端点检测），system 为原系统路径；setEngine/getStatus 供 TS
- 设置页（首页⚙）：内嵌/系统单选，系统无 TTS 且无识别时灰不可选；存档 settings.engine
- 测试构建 ABI 加了 x86_64（LDPlayer 用）；正式发布可裁回 arm64-v8a
- kotlin-stdlib 1.9.25 加入 gradle（sherpa Kotlin 类运行时需要）

## sherpa 集成验证（2026-07-28，模拟器实测）

- ✅ 编译+运行：logcat `embedded TTS ready, sampleRate=8000`、`embedded ASR ready`，零崩溃
- ✅ TTS：设置页试听 → sherpa 生成 → AudioTrack 播放（仅弃用警告）
- ✅ 设置页：内嵌●选中、系统语音灰「未检测到系统语音服务，不可用」、试听按钮
- ✅ 跟读：🎤 按钮回归、首次点按弹麦克风权限、允许后录音→流式解码→静音超时→「没听清，再试一次吧」
- APK 119.9MB（双 ABI + 58MB 模型）

## 分支打包（2026-07-28）

- 双配置：buildConfig_device.json（arm64-v8a）/ buildConfig_emulator.json（x86_64），outputName 分别 android-device / android-emulator，产物目录互不覆盖；native/engine/android 共享补丁
- 一键脚本 tools/build-apk.ps1 device|emulator [-Install]
- 产物已验证：device 83.8MB 仅 lib/arm64-v8a；emulator 87.4MB 仅 lib/x86_64、装入 LDPlayer 启动正常、双语音引擎 ready
- **两个坑（已修）**：① buildConfig 里塞非标准 taskName 字段 → Creator 构建器无限挂起（CPU 空转小时级）；② 嵌套 powershell 管道包住 CocosCreator.exe 启动同样挂死 → 脚本改 Start-Process -Wait 独立启动

## iOS 端（2026-07-28，Windows 侧全部备好）

- buildConfig_ios.json；`tools\build-apk.ps1 ios` 生成工程（build/ios 资产 6.8MB + native/engine/ios 源码）
- 语音走 iOS 系统（AVSpeechSynthesizer + SFSpeechRecognizer，中文自带，不内嵌 sherpa）：native-src/SpeechBridgeIOS.mm 已接入 CMakeLists（含 Speech/AVFoundation framework 链接）、Info.plist 已加麦克风/语音识别权限、Speech.ts 有 iOS 分支（JsbBridge 回传）、设置页 iOS 上内嵌灰/系统默认
- 编译签名装机必须 Mac + Xcode：步骤在 game/IOS-BUILD.md（路线A Mac；路线B 无 Mac 用 GitHub Actions + Sideloadly）
- Mac 版 Creator 直链已验真：CocosCreator-v3.8.8-mac-121518.zip（206 可下）
- ✅ 云构建打通（2026-07-28）：仓库 github.com/anbingxi/hanzi-learning-game，Actions「iOS unsigned IPA」全绿，产物 hanzi-planet-unsigned-ipa 12.1MB。SpeechBridgeIOS.mm 云端编译通过。修了三处：Creator 二进制 find 深度、iOS 配置键 packageName、去掉 CONFIGURATION_BUILD_DIR 覆盖（引擎静态库链接路径写死 archives/Release）
- 安装：Actions 下载 ipa → 爱思助手/Sideloadly + Apple ID 侧载（7 天续签）

## 待人工确认

- [ ] TTS 听感：aishell3 是 8kHz（电话音质）。嫌闷可换 22kHz piper 模型（vits-piper-zh_CN-chaowen-medium，约 +30MB，需附带 espeak-ng-data）
- [ ] 跟读识别准确率需真人/真机实测（VM 无麦克风输入源，机器只能验回路）

## 遗留小事

- 组词偶现语料怪词（如「马丁」出自 jieba 词频）；如需儿童向词表可在 build-data.mjs 加白名单过滤
- game/native-src/SpeechBridge.java 是源头，改动后跑 patch-native.ps1 同步
