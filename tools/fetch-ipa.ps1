# fetch-ipa.ps1 — 从 GitHub Actions 拉取最新成功构建的未签名 ipa 到 output\
# 用法：powershell -ExecutionPolicy Bypass -File tools\fetch-ipa.ps1
$ErrorActionPreference = 'Stop'
$root = "D:\work\test\chinese"
$repo = "anbingxi/hanzi-learning-game"

# 用 git 凭据管理器里已存的 GitHub token（推送用的同一份）；临时文件重定向避免管道换行问题
$credIn = "$env:TEMP\gitcred-in.txt"
[System.IO.File]::WriteAllText($credIn, "protocol=https`nhost=github.com`n`n")
$cred = cmd /c "git credential fill < `"$credIn`"" 2>$null
Remove-Item $credIn -Force -Confirm:$false
$token = ($cred | Select-String '^password=').ToString().Substring(9)
if (-not $token) { throw "拿不到 GitHub 凭据，请先 git push 一次完成登录" }
$h = @{ Authorization = "Bearer $token"; 'User-Agent' = 'hanzi-planet' }

$runs = Invoke-RestMethod -Headers $h -Uri "https://api.github.com/repos/$repo/actions/runs?status=success&per_page=10"
$run = $runs.workflow_runs | Where-Object { $_.name -eq 'iOS unsigned IPA' } | Select-Object -First 1
if (-not $run) { throw "没有成功的 iOS 构建" }
Write-Host "最新成功构建: $($run.head_sha.Substring(0,7)) @ $($run.created_at)"

$arts = Invoke-RestMethod -Headers $h -Uri $run.artifacts_url
$art = $arts.artifacts | Where-Object { $_.name -eq 'hanzi-planet-unsigned-ipa' } | Select-Object -First 1
if (-not $art) { throw "该构建没有 ipa 产物（可能已过期）" }

New-Item -ItemType Directory -Force "$root\output" | Out-Null
$zip = "$env:TEMP\hanzi-ipa.zip"
Invoke-WebRequest -Headers $h -Uri $art.archive_download_url -OutFile $zip
Expand-Archive -Path $zip -DestinationPath "$root\output" -Force
Remove-Item $zip -Force -Confirm:$false
$ipa = Get-Item "$root\output\hanzi-planet-unsigned.ipa"
Write-Host "IPA: $($ipa.FullName)  $([math]::Round($ipa.Length/1MB,1))MB" -ForegroundColor Green
