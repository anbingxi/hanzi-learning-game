# 断点接管任务书（粘进 /goal 即可执行）

你是执行者，本文档是唯一任务来源；中途没人可问，拿不准的写进 `BLOCKED.md`，跳过做别的，交付时一起提交。
断了或换会话：先读 `PROGRESS.md`（在 D:\work\test\chinese\）接着做，别重做；每完成一项立刻更新它。
这活为什么干：给 6-8 岁儿童的识字游戏「汉字星球」已全部写完（代码/数据/美术），只差把 Android APK 构建出来并在模拟器上验收——干完后 D:\work\test\chinese\game\build 下有能装能玩的 APK。
要求打架时让步顺序：游戏能装能玩通 > 语音（发音+跟读）全功能 > 构建告警清零。
「不许」是死规矩，违反即失败；「建议」可绕，绕了在 PROGRESS.md 记一句为什么。

## 我替领导拍的板
- 模拟器没有中文语音时装 Google TTS/语音服务的具体方式（猜的：adb 装 APK 或换带 GMS 的模拟器镜像）→ 若 2 小时内装不上，降级验收：APK 功能全通过 + 语音降级路径正常，语音全功能转真机手测｜代价：领导要求语音全功能，需回来补
- NDK 用 28.2.13676358（Creator 3.8.8 官方推荐 28+，实测于 asar 内文案）

## 界限
- 只许改：game\（除下面禁区）、tools\、PROGRESS.md、BLOCKED.md
- 碰都不许碰：level-*.txt、DESIGN.md、tools\test-core.mjs、tools\verify-data.mjs、CLAUDE.md
- 顺手活（改玩法、调 UI、升级依赖）一律进 BLOCKED.md

## 现状（2026-07-28 实测）
- Cocos Creator 3.8.8：D:\cocos\editors\3.8.8\CocosCreator.exe。CLI 必须带 `--disable-gpu --disable-gpu-compositing --no-sandbox`，否则 GPU 进程崩（本机无 GPU）
- 构建命令（已验证能跑到 android 插件阶段）：
  `& "D:\cocos\editors\3.8.8\CocosCreator.exe" --disable-gpu --disable-gpu-compositing --no-sandbox --project "D:\work\test\chinese\game" --build "configPath=D:\work\test\chinese\game\buildConfig_android.json"`
- SDK/NDK/JDK 路径必须写在 buildConfig_android.json 的 packages.android 里（sdkPath/ndkPath/javaHome，已写好）；全局偏好 program.json 对 CLI 无效（实测 3 次）
- JDK17：C:\Program Files\Eclipse Adoptium\jdk-17.0.19.10-hotspot；SDK：C:\Users\Administrator\AppData\Local\Android\Sdk（platforms 31-36，NDK 21/27/28/29）
- 模拟器 emulator-5554 在线（adb 在 SDK\platform-tools）
- 纯逻辑测试基线：`cd D:\work\test\chinese\tools; npx tsx test-core.mjs` → 28 passed（不可退）
- 原生接入脚本已备好未跑：tools\patch-native.ps1（语音桥/权限/图标，幂等）

## 任务 0
跑上面「现状」里每条命令核对：Creator exe 存在、adb devices 有 emulator-5554、test-core 28 passed。对不上停手写 BLOCKED.md。核对后把理解的目标/顺序/最大风险 ≤10 行写进 PROGRESS.md 再动工。

## 任务 1：出 APK
构建命令跑到 EXITCODE=0；报错就读 game\temp\builder\log\ 最新日志修（只许改 buildConfig/工程自身代码，不许砍功能）。成功后跑 `powershell -File tools\patch-native.ps1`，再到 game\build\android\proj 跑 `.\gradlew assembleDebug`（环境变量 JAVA_HOME 设上面 JDK17）。
验收：`Get-ChildItem game\build\android -Recurse -Filter *.apk` 有产物且 >20MB。
同一报错连修 3 次不过 → 写 BLOCKED.md 换下一项。

## 任务 2：装机验收
`adb install -r <apk>` 后 `adb shell pm list packages | Select-String com.hanzi.planet` 有输出；`adb shell monkey -p com.hanzi.planet 1` 启动后 `adb logcat -d | Select-String -Pattern "FATAL|AndroidRuntime"` 无本包崩溃。
然后照 D:\work\test\chinese\DESIGN.md 第 9 节六条清单逐条验，每条在 PROGRESS.md 记「过/不过+证据一行」。跟读题在模拟器无麦时应自动降级为听音选字——降级路径正常运作也要留证据。

## 规矩
- 不许：跳过/删除/放宽任何测试与验收条款、mock 掉语音桥来「通过」跟读验收、`|| true`、把 DESIGN.md 六条改少
- 不新增全局依赖；必须加的写 BLOCKED.md
- 结果比现状差（如把能过的 test-core 改挂）就回滚如实报告

## 完成条件
1. game\build 下存在 app-debug.apk（>20MB），且对话里贴出 adb install 成功输出 + pm list 命中 com.hanzi.planet
2. test-core 仍 28 passed、被禁文件 `git status`/字节数无变化，DESIGN.md 六条每条在 PROGRESS.md 有过/不过记录
每条都要在对话里贴实际命令输出，只说做完了不算。BLOCKED.md 随交付提交（空也写「无」）。止损：累计 25 轮修不完即停，如实汇报卡点。
