# build-apk.ps1 — 一键出包（分真机/模拟器两种口味）
# 用法：powershell -ExecutionPolicy Bypass -File tools\build-apk.ps1 device
#       powershell -ExecutionPolicy Bypass -File tools\build-apk.ps1 emulator [-Install]
param(
    [Parameter(Mandatory = $true)][ValidateSet('device', 'emulator', 'ios')][string]$Flavor,
    [switch]$Install
)
$ErrorActionPreference = 'Stop'
$root = "D:\work\test\chinese"
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.19.10-hotspot"
$env:ANDROID_HOME = "C:\Users\Administrator\AppData\Local\Android\Sdk"
$cfg = "$root\game\buildConfig_$Flavor.json"
$out = if ($Flavor -eq 'ios') { 'ios' } else { "android-$Flavor" }

Write-Host "=== [1/3] Cocos Creator 构建 ($Flavor) ===" -ForegroundColor Cyan
# 注意：不要用管道包 Creator（嵌套 powershell 下会挂死），Start-Process 独立启动
$p = Start-Process -FilePath "D:\cocos\editors\3.8.8\CocosCreator.exe" -ArgumentList @(
    '--disable-gpu', '--disable-gpu-compositing', '--no-sandbox',
    '--project', "$root\game", '--build', "configPath=$cfg"
) -PassThru -Wait -WindowStyle Hidden
Write-Host "Creator exit: $($p.ExitCode)"
if ($Flavor -eq 'ios') {
    if (-not (Test-Path "$root\game\build\ios\data")) { throw "iOS 工程生成失败" }
    # 语音桥与权限已在 native\engine\ios 持久化；重新生成后确保仍在
    Copy-Item "$root\game\native-src\SpeechBridgeIOS.mm" "$root\game\native\engine\ios\SpeechBridgeIOS.mm" -Force
    Write-Host "iOS 工程已生成：game\build\ios + native\engine\ios（后续步骤见 game\IOS-BUILD.md）" -ForegroundColor Green
    exit 0
}
if (-not (Test-Path "$root\game\build\$out\proj\gradlew.bat")) { throw "Creator 构建失败：build\$out\proj 不存在" }

Write-Host "=== [2/3] 原生补丁（语音桥/权限/sherpa/图标）===" -ForegroundColor Cyan
powershell -ExecutionPolicy Bypass -File "$root\tools\patch-native.ps1" | Select-Object -Last 1

Write-Host "=== [3/3] Gradle 出包 ===" -ForegroundColor Cyan
Set-Location "$root\game\build\$out\proj"
.\gradlew.bat assembleDebug --console=plain 2>&1 | Select-Object -Last 3
if ($LASTEXITCODE -ne 0) { throw "gradle 失败" }

$apk = Get-ChildItem "$root\game\build\$out\proj\build" -Recurse -Filter *.apk | Where-Object { $_.Name -match 'debug' } | Select-Object -First 1
New-Item -ItemType Directory -Force "$root\output" | Out-Null
$dst = "$root\output\hanzi-planet-$Flavor.apk"
Copy-Item $apk.FullName $dst -Force
Write-Host "APK: $dst  $([math]::Round($apk.Length/1MB,1))MB" -ForegroundColor Green

if ($Install -and $Flavor -eq 'emulator') {
    & "D:\leidian\LDPlayer9\adb.exe" -s emulator-5554 install -r $apk.FullName 2>&1 | Select-Object -Last 1
}
