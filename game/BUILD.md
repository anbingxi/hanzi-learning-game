# BUILD.md — 从源码到 Android APK

## 前置环境（一次性）

| 组件 | 版本 | 说明 |
|---|---|---|
| Cocos Dashboard + Creator | 3.8.x | https://www.cocos.com/creator-download |
| JDK | 17 | Creator 3.8 要求 |
| Android SDK | API 33+，NDK r21+ | 可通过 Android Studio 或 Creator 偏好设置下载 |

Creator 偏好设置 → 外部程序：填 JDK / Android SDK / NDK 路径。

## 首次打开工程

1. Cocos Dashboard → 打开工程 → 选 `game/` 目录。Creator 会生成 `temp/`、`library/`、各 `.meta`（Main.ts 的 meta 已固定 uuid，勿覆盖删除）。
2. 打开 `assets/scenes/main.scene`，确认 Canvas 上挂着 `Main` 组件。若丢失：把 `assets/scripts/Main.ts` 拖到 Canvas 节点上即可。
3. 纹理导入类型：选中 `assets/resources/textures/` 下所有图片 → 属性检查器 Type 改为 `sprite-frame` → 应用。
4. 菜单 项目 → 项目设置 → 项目数据：设计分辨率 720×1280，适配宽度。
5. 点预览（浏览器）：应能走通 首页 → 星球 → 关卡 → 认字 → 闯关 → 结算。浏览器预览用 Web Speech API（Chrome 可用 TTS；ASR 需联网）。

## 一键出包（推荐）

```powershell
powershell -ExecutionPolicy Bypass -File tools\build-apk.ps1 device      # 真机包 → output\hanzi-planet-device.apk
powershell -ExecutionPolicy Bypass -File tools\build-apk.ps1 emulator -Install  # 模拟器包 → output\...，并装入 LDPlayer
powershell -ExecutionPolicy Bypass -File tools\fetch-ipa.ps1             # 拉取最新 CI ipa → output\hanzi-planet-unsigned.ipa
```

所有安装包统一汇集在 `output\`。

配置分支：`game\buildConfig_device.json`（arm64-v8a）/ `game\buildConfig_emulator.json`（x86_64），输出目录 `build\android-device` 与 `build\android-emulator` 互不覆盖；`native\engine\android` 两者共享（补丁只打一次）。

## Android 构建（手动步骤，了解原理用）

1. 项目 → 构建发布 → 平台 Android：
   - App Name: 汉字星球；包名: `com.hanzi.planet`
   - 竖屏 Portrait；API Level 33+
2. 第一次点「构建」生成 `native/engine/android/`，然后做原生接入（只需一次）：
   - 复制 `native-src/SpeechBridge.java` → `native/engine/android/app/src/com/hanzi/SpeechBridge.java`
   - `native/engine/android/app/AndroidManifest.xml` 加：
     `<uses-permission android:name="android.permission.RECORD_AUDIO"/>`
     `<queries><intent><action android:name="android.speech.RecognitionService"/></intent></queries>`
   - `native/engine/android/app/src/.../AppActivity.java` 的 `onCreate` 末尾加：
     `com.hanzi.SpeechBridge.init(this);`（import 或全限定名均可）
   - app 模块 `build.gradle` dependencies 确认有 `androidx.core:core`（权限 API 用）
   - 应用图标：用 `art/ui/icon.png` 替换 `native/engine/android/app/res/mipmap-*/ic_launcher*`
3. 再次「构建」→「生成」（gradle assembleDebug），产物：
   `build/android/proj/build/app/outputs/apk/debug/app-debug.apk`
4. 真机安装：`adb install -r app-debug.apk`

## 内嵌语音（sherpa-onnx）

- 资产源头：`native-src/libs/sherpa-onnx-1.13.4.aar` + `native-src/sherpa-assets/{tts,asr}`（TTS=vits-icefall-zh-aishell3 去 rule.far ~32MB；ASR=streaming-zipformer-small-ctc-zh-int8 ~26MB）
- `tools/patch-native.ps1` 自动：复制 AAR 到 app/libs（gradle fileTree 自动引入）、模型到 app/sherpa-assets（gradle assets.srcDir）、追加 kotlin-stdlib 依赖
- 默认引擎内嵌；设置页（首页⚙）可切系统语音，系统无 TTS/识别时选项置灰
- 换 TTS 模型：替换 sherpa-assets/tts 内文件并同步改 SpeechBridge.java 的路径/配置（如换 22kHz piper 模型需加 espeak-ng-data 的 dataDir）
- 正式发布可把 buildConfig_android.json 的 appABIs 裁回 ["arm64-v8a"]（x86_64 仅供模拟器测试，APK 可减 ~30MB）

## 验收

跑 DESIGN.md §9 六条手测清单。注意：
- 系统 TTS 需设备装有中文语音包（设置→无障碍→TTS，Google/厂商引擎均可）
- ASR 用系统识别服务，多数国产 ROM 内置；没有则跟读题自动降级为听音选字，不阻断
