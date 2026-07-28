# IOS-BUILD.md — iPhone 自装（不上架）

Windows 侧已备好：`build\ios\proj` Xcode 工程、iOS 语音桥（系统中文 TTS/识别，无需 sherpa，包小 60MB）、权限配置。
编译签名装机必须 macOS + Xcode（苹果硬限制）。两条路线：

## 路线 A：有 Mac（推荐）

Windows 上 Creator 只能生成 iOS 工程源料（`build/ios` 资产 + `native/engine/ios` 源码，语音桥/权限已配好），
`.xcodeproj` 要在 Mac 上生成一次：

1. 整个项目目录拷到 Mac（保持结构；level-*.txt/tools 可不带）
2. Mac 装 Xcode（App Store）+ Cocos Creator 3.8.8（下载 dmg 直链：
   `https://download.cocos.com/CocosCreator/v3.8.8/CocosCreator-v3.8.8-mac-121518.zip`，解压即用免 Dashboard）
3. Creator 打开 `game/` 工程 → 构建发布 → 平台 iOS（Bundle ID `com.hanzi.planet`，竖屏）→ 构建
   （会复用 native/engine/ios 里已配好的语音桥、CMakeLists、Info.plist 权限，生成 `build/ios/proj/hanzi-planet.xcodeproj`）
4. Xcode 打开该 xcodeproj → Signing & Capabilities：
   - Xcode → Settings → Accounts 添加你的 Apple ID（免费账号即可）→ Team 选它，勾自动签名
   - Bundle Id 冲突就改成 `com.你的名字.hanzi`
5. iPhone 连 Mac → 设备选你的手机 → ⌘R，装机完成
6. 手机上信任证书：设置 → 通用 → VPN与设备管理 → 信任

**免费账号限制**：签名 7 天过期，过期后重新 ⌘R 装一次即可（数据不丢）；同时最多 3 个自签 App。
付费开发者账号（$99/年）签名 1 年有效。

## 路线 B：没 Mac（已配好，当前采用）

workflow 在 `.github/workflows/ios-build.yml`（macos runner：装 Creator → 构建 iOS 工程 → xcodebuild 无签名编译 → 打包 ipa 产物）。

1. GitHub 建**私有**仓库，本地推上去：
   ```
   git remote add origin https://github.com/<你>/<仓库名>.git
   git push -u origin main
   ```
2. 仓库页 → Actions → 「iOS unsigned IPA」→ Run workflow（push 后也会自动跑），约 20-30 分钟
3. 跑完在该 run 的 Artifacts 下载 `hanzi-planet-unsigned-ipa`
4. Windows 侧载（二选一）：
   - **爱思助手**：工具箱 → IPA 签名 → 导入 ipa + 你的 Apple ID 签名 → 安装到已连接的 iPhone
   - **Sideloadly**（sideloadly.io）：拖入 ipa → 填 Apple ID → Start
   （Apple ID 建议用 App 专用密码：appleid.apple.com → 登录与安全 → App 专用密码）
5. 手机上信任证书：设置 → 通用 → VPN与设备管理 → 信任；免费签名 7 天过期，重跑 Sideloadly 即续

## 语音说明

iOS 端不内嵌 sherpa：iPhone 系统自带高质量中文 TTS（Siri 音色）和 SFSpeechRecognizer 识别，
桥代码 `native-src/SpeechBridgeIOS.mm` 直接用系统能力，设置页里「内嵌语音」在 iOS 显示灰色、「系统语音」默认启用。
首次跟读会弹麦克风+语音识别两个授权弹窗。

## 重新生成 iOS 工程（代码改动后）

Windows 上：
```powershell
powershell -ExecutionPolicy Bypass -File tools\build-apk.ps1 ios   # 只生成工程，不出包
```
然后重复路线 A 第 4-5 步（Xcode 工程结构没变时只需 ⌘R）。
