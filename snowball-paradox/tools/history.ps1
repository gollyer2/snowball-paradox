# Dot-source in a dedicated terminal to use this project's independent Git directory.
$env:GIT_DIR=(Resolve-Path "$PSScriptRoot/../.tools/history.git" -ErrorAction Stop).Path
$env:GIT_WORK_TREE=(Resolve-Path "$PSScriptRoot/../..").Path
$env:PYLON_AGENT='codex'
$pylon=(Resolve-Path "$PSScriptRoot/../.tools/pylon-windows-amd64/pylon.exe" -ErrorAction Stop).Path
Set-Location -LiteralPath "$PSScriptRoot/.."
git status -sb
# Keep the local Pylon profile separate from any network account.
$env:CODEX_HOME=(Resolve-Path "$HOME/.codex").Path
$env:USERPROFILE=(Resolve-Path .tools/offline).Path
$env:HOME=$env:USERPROFILE
$env:APPDATA=$env:USERPROFILE
$env:LOCALAPPDATA=$env:USERPROFILE
