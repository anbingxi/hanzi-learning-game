# patch-native.ps1 — Creator 首次 android 构建生成 native/ 后执行：接语音桥、权限、图标
# 幂等：重复执行安全
$ErrorActionPreference = 'Stop'
$root = "D:\work\test\chinese"
$eng = "$root\game\native\engine\android"
if (-not (Test-Path $eng)) { Write-Host "native/engine/android 不存在，先用 Creator 构建一次 android"; exit 1 }

# 1. SpeechBridge.java
$dst = "$eng\app\src\com\hanzi"
New-Item -ItemType Directory -Force $dst | Out-Null
Copy-Item "$root\game\native-src\SpeechBridge.java" "$dst\SpeechBridge.java" -Force
Write-Host "[1/4] SpeechBridge.java -> $dst"

# 2. AndroidManifest: RECORD_AUDIO + 语音服务 queries
$mf = "$eng\app\AndroidManifest.xml"
$xml = Get-Content $mf -Raw -Encoding UTF8
if ($xml -notmatch 'RECORD_AUDIO') {
    $xml = $xml -replace '(<uses-permission[^>]*INTERNET[^>]*/>)', "`$1`n    <uses-permission android:name=`"android.permission.RECORD_AUDIO`"/>"
    if ($xml -notmatch 'RECORD_AUDIO') { # 没有 INTERNET 行则插在 manifest 开标签后
        $xml = $xml -replace '(<manifest[^>]*>)', "`$1`n    <uses-permission android:name=`"android.permission.RECORD_AUDIO`"/>"
    }
}
if ($xml -notmatch 'RecognitionService') {
    $xml = $xml -replace '(</manifest>)', "    <queries><intent><action android:name=`"android.speech.RecognitionService`"/></intent></queries>`n`$1"
}
[System.IO.File]::WriteAllText($mf, $xml, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "[2/4] AndroidManifest 权限/queries 完成"

# 3. AppActivity.onCreate 注入 SpeechBridge.init(this)
$act = Get-ChildItem "$eng\app\src" -Recurse -Filter "AppActivity.java" | Select-Object -First 1
if (-not $act) { Write-Host "找不到 AppActivity.java"; exit 1 }
$java = Get-Content $act.FullName -Raw -Encoding UTF8
if ($java -notmatch 'SpeechBridge\.init') {
    $java = $java -replace '(super\.onCreate\(savedInstanceState\);)', "`$1`n        com.hanzi.SpeechBridge.init(this);"
    [System.IO.File]::WriteAllText($act.FullName, $java, (New-Object System.Text.UTF8Encoding($false)))
}
Write-Host "[3/4] AppActivity 注入完成: $($act.FullName)"

# 4. sherpa-onnx：AAR + 模型资产 + gradle 依赖
$libs = "$eng\app\libs"
New-Item -ItemType Directory -Force $libs | Out-Null
Copy-Item "$root\game\native-src\libs\sherpa-onnx-1.13.4.aar" $libs -Force
$sherpaDst = "$eng\app\sherpa-assets\sherpa"
New-Item -ItemType Directory -Force $sherpaDst | Out-Null
Copy-Item "$root\game\native-src\sherpa-assets\tts" $sherpaDst -Recurse -Force
Copy-Item "$root\game\native-src\sherpa-assets\asr" $sherpaDst -Recurse -Force
$gradle = "$eng\app\build.gradle"
$g = Get-Content $gradle -Raw -Encoding UTF8
if ($g -notmatch 'sherpa-assets') {
    $g = $g -replace '(assets\.srcDir "\$\{RES_PATH\}/data")', "`$1`n        assets.srcDir `"sherpa-assets`""
}
if ($g -notmatch 'kotlin-stdlib:1\.9') {
    $g = $g -replace "(implementation project\(':libcocos'\))", "`$1`n    implementation `"org.jetbrains.kotlin:kotlin-stdlib:1.9.25`""
}
[System.IO.File]::WriteAllText($gradle, $g, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "[4/5] sherpa AAR/模型/gradle 完成"

# 5. 应用图标（按密度缩放 art/ui/icon.png）
Add-Type -AssemblyName System.Drawing
$icon = "$root\art\ui\icon.png"
$sizes = @{ 'mipmap-mdpi' = 48; 'mipmap-hdpi' = 72; 'mipmap-xhdpi' = 96; 'mipmap-xxhdpi' = 144; 'mipmap-xxxhdpi' = 192 }
$resDir = "$eng\app\res"
$src = [System.Drawing.Image]::FromFile($icon)
foreach ($k in $sizes.Keys) {
    $d = Join-Path $resDir $k
    if (-not (Test-Path $d)) { continue }
    $s = $sizes[$k]
    $bmp = New-Object System.Drawing.Bitmap($s, $s)
    $gr = [System.Drawing.Graphics]::FromImage($bmp)
    $gr.InterpolationMode = 'HighQualityBicubic'
    $gr.DrawImage($src, 0, 0, $s, $s)
    Get-ChildItem $d -Filter 'ic_launcher*.png' | ForEach-Object { $bmp.Save($_.FullName, [System.Drawing.Imaging.ImageFormat]::Png) }
    $gr.Dispose(); $bmp.Dispose()
}
$src.Dispose()
Write-Host "[5/5] 图标替换完成"
Write-Host "全部完成。接下来重新构建/生成 APK。"
