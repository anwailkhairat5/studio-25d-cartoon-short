param(
  [string]$Message = "chore: update studio-25d-cartoon-short skill & character rigs",
  [string]$WorkspacePath = (Join-Path $HOME ".gemini\antigravity\scratch\studio-25d-animator")
)

Set-Location $PSScriptRoot
if (Test-Path "$WorkspacePath\src") {
  Write-Host "Syncing latest character rigs & 3D sets from $WorkspacePath..." -ForegroundColor Cyan
  node assets/scripts/sync-starter.mjs $WorkspacePath
}

git add -A
$status = git status --porcelain
if (-not $status) {
  Write-Host "No changes to publish — GitHub is already up to date!" -ForegroundColor Green
  exit 0
}

git commit -m $Message
if ($LASTEXITCODE -eq 0) {
  git push origin main
  if ($LASTEXITCODE -eq 0) {
    Write-Host "Published successfully to https://github.com/anwailkhairat5/studio-25d-cartoon-short !" -ForegroundColor Green
  }
}
