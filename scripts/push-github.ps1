param(
  [string]$RemoteUrl = "https://github.com/KUOCJ1/calendar-control-center.git"
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  throw "Git is required but was not found."
}

$root = git rev-parse --show-toplevel
Set-Location $root

$branch = git branch --show-current
if ($branch -ne "main") {
  throw "Expected branch main, got $branch."
}

$status = git status --porcelain
if ($status) {
  throw "Working tree is not clean. Commit or discard changes before pushing."
}

$existingRemote = git remote get-url origin 2>$null
if ($LASTEXITCODE -ne 0) {
  git remote add origin $RemoteUrl
} elseif ($existingRemote -ne $RemoteUrl) {
  throw "origin already points to $existingRemote. Expected $RemoteUrl."
}

Write-Host "Pushing main to $RemoteUrl"
git push -u origin main
