# AlphaGateTerm Windows CLI Installer (PowerShell 5.1+)
# Fetches the latest release from GitHub, verifies SHA-256 against SHA256SUMS.txt, and launches the installer.
# Set $env:ALPHAGATETERM_SILENT = '1' before running for unattended (/S) installation.

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Repo = 'abdulrahman-a-muhammad0/AlphaGateTerm-releases'
$ApiUrl = "https://api.github.com/repos/$Repo/releases/latest"
$Headers = @{
  Accept = 'application/vnd.github+json'
  'User-Agent' = 'AlphaGateTerm-CLI-Installer'
}

Write-Host "Fetching latest AlphaGateTerm release metadata..." -ForegroundColor Cyan
$Release = Invoke-RestMethod -Uri $ApiUrl -Headers $Headers -UseBasicParsing
$Tag = $Release.tag_name
$Assets = @($Release.assets)

$Installer = $Assets | Where-Object { $_.name -like '*.exe' -and $_.name -notlike '*.blockmap' } | Select-Object -First 1
$SumsAsset = $Assets | Where-Object { $_.name -eq 'SHA256SUMS.txt' } | Select-Object -First 1

if (-not $Installer) {
  throw "Could not find a Windows .exe installer in release $Tag."
}
if (-not $SumsAsset) {
  throw "Could not find SHA256SUMS.txt in release $Tag; refusing unverified download."
}

$WorkDir = Join-Path ([IO.Path]::GetTempPath()) ("alphagateterm-install-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Force -Path $WorkDir | Out-Null

try {
  $ExePath = Join-Path $WorkDir $Installer.name
  $SumsPath = Join-Path $WorkDir 'SHA256SUMS.txt'

  Write-Host "Downloading $($Installer.name) ($Tag)..." -ForegroundColor Cyan
  Invoke-WebRequest -Uri $Installer.browser_download_url -OutFile $ExePath -UseBasicParsing
  Invoke-WebRequest -Uri $SumsAsset.browser_download_url -OutFile $SumsPath -UseBasicParsing

  $ExpectedHash = $null
  foreach ($Line in (Get-Content -Path $SumsPath)) {
    if ($Line -match '^\s*([0-9a-fA-F]{64})\s+\*?(.+?)\s*$') {
      if ($Matches[2].Trim() -eq $Installer.name) {
        $ExpectedHash = $Matches[1].ToLowerInvariant()
        break
      }
    }
  }

  if (-not $ExpectedHash) {
    throw "No SHA-256 entry found for $($Installer.name) in SHA256SUMS.txt."
  }

  $ActualHash = (Get-FileHash -Path $ExePath -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($ActualHash -ne $ExpectedHash) {
    throw "SHA-256 verification FAILED for $($Installer.name). Expected $ExpectedHash, got $ActualHash."
  }

  Write-Host "SHA-256 verified: $ActualHash" -ForegroundColor Green

  if ($env:ALPHAGATETERM_SILENT -eq '1') {
    Write-Host "Running silent installer (/S)..." -ForegroundColor Cyan
    $Proc = Start-Process -FilePath $ExePath -ArgumentList '/S' -Wait -PassThru
  } else {
    Write-Host "Launching AlphaGateTerm installer..." -ForegroundColor Cyan
    $Proc = Start-Process -FilePath $ExePath -Wait -PassThru
  }

  if ($Proc.ExitCode -ne 0) {
    throw "Installer exited with code $($Proc.ExitCode)."
  }

  Write-Host "AlphaGateTerm $Tag installed successfully." -ForegroundColor Green
} finally {
  if (Test-Path $WorkDir) {
    Remove-Item -Recurse -Force -Path $WorkDir -ErrorAction SilentlyContinue
  }
}
