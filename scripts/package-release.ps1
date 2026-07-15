param(
  [string]$OutputDir = "release"
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  throw "Git is required but was not found."
}

$root = git rev-parse --show-toplevel
Set-Location $root

$status = git status --porcelain
if ($status) {
  throw "Working tree is not clean. Commit changes before packaging."
}

$commit = git rev-parse --short HEAD
$archiveDir = Join-Path $root $OutputDir
$archivePath = Join-Path $archiveDir "calendar-control-center-$commit.zip"

New-Item -ItemType Directory -Force -Path $archiveDir | Out-Null
git archive --format zip --output $archivePath --prefix "calendar-control-center/" HEAD

Write-Host "Created $archivePath"
