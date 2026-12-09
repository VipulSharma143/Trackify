# Starts Metro, forwards port 8081 via adb reverse, and optionally builds/runs Android.
# Usage (PowerShell from repo root):
#   powershell -ExecutionPolicy Bypass -File scripts/start-android.ps1
param(
  [switch]$MetroOnly
)

$ErrorActionPreference = 'Stop'
$Root = Resolve-Path (Join-Path $PSScriptRoot '..')
Set-Location $Root

$Sdk = $env:ANDROID_HOME
if (-not $Sdk) { $Sdk = $env:ANDROID_SDK_ROOT }
if (-not $Sdk -and (Test-Path "$env:LOCALAPPDATA\Android\Sdk")) {
  $Sdk = "$env:LOCALAPPDATA\Android\Sdk"
  $env:ANDROID_HOME = $Sdk
}

if ($Sdk -and (Test-Path "$Sdk\platform-tools\adb.exe")) {
  $Adb = "$Sdk\platform-tools\adb.exe"
  & $Adb reverse tcp:8081 tcp:8081 | Out-Null
  Write-Host "Forwarded tcp:8081 -> tcp:8081 via adb reverse."
} else {
  Write-Warning "adb.exe not found; if Metro is running, ensure emulator port 8081 is forwarded."
}

if ($MetroOnly) {
  npm run start --prefix mobile
  exit $LASTEXITCODE
}

npm run android --prefix mobile
