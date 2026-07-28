# setup-cocos.ps1 — 安装 Cocos 环境助手（手动执行）
# 用法：powershell -ExecutionPolicy Bypass -File tools\setup-cocos.ps1
# JDK17 与 Android SDK 本机已有，只缺 Cocos Creator。

$ErrorActionPreference = 'Continue'
$dl = "https://download.cocos.com/CocosDashboard/v2.2.1/CocosDashboard-v2.2.1-win-112616.exe"
$exe = "$env:TEMP\CocosDashboard-v2.2.1-win.exe"

Write-Host "=== 1/3 下载 Cocos Dashboard ===" -ForegroundColor Cyan
Write-Host "提示：cocos CDN 封海外 IP。若你已把 Clash 切直连/国内节点，本脚本可直接下载；否则会打开浏览器让你手动下。"
$ok = $false
try {
    Invoke-WebRequest -Uri $dl -OutFile $exe -UserAgent "Mozilla/5.0" -TimeoutSec 300
    if ((Get-Item $exe).Length -gt 10MB) { $ok = $true }
} catch { Write-Host "自动下载失败：$($_.Exception.Message)" -ForegroundColor Yellow }

if (-not $ok) {
    Write-Host "打开官网下载页，请手动点击「下载 Cocos Dashboard」(Windows)：" -ForegroundColor Yellow
    Start-Process "https://www.cocos.com/creator-download"
    Write-Host "下载完成后，把 exe 路径拖进来按回车（或直接双击安装后按回车跳过）："
    $manual = Read-Host "exe 路径(可留空)"
    if ($manual -and (Test-Path $manual)) { $exe = $manual; $ok = $true }
}

if ($ok) {
    Write-Host "=== 2/3 安装 Dashboard ===" -ForegroundColor Cyan
    # 校验数字签名（防第三方篡改）
    $sig = Get-AuthenticodeSignature $exe
    Write-Host "签名状态: $($sig.Status)  签名者: $($sig.SignerCertificate.Subject)"
    Start-Process $exe -Wait
}

Write-Host "=== 3/3 装 Creator 3.8.8（人工步骤）===" -ForegroundColor Cyan
Write-Host @"
1. 打开 Cocos Dashboard，登录/注册 Cocos 账号
2. 左侧「编辑器」→「安装编辑器」→ 选 3.8.8 → 安装（默认装到 C:\ProgramData\cocos\editors）
3. 装完回到 Claude 会话说「装好了」
"@

# 自动探测结果
$found = Get-ChildItem "C:\ProgramData\cocos\editors","$env:USERPROFILE\cocos\editors","D:\cocos\editors" -Recurse -Filter CocosCreator.exe -ErrorAction SilentlyContinue | Select-Object -First 1
if ($found) { Write-Host "已检测到 Creator: $($found.FullName)" -ForegroundColor Green }
else { Write-Host "尚未检测到 CocosCreator.exe（装完 Creator 后再跑本脚本可复查）" -ForegroundColor Yellow }
