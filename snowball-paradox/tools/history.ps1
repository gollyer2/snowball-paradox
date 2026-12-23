# Dot-source in a dedicated terminal to use this project's independent Git directory.
$env:GIT_DIR=(Resolve-Path "$PSScriptRoot/../.tools/history.git" -ErrorAction Stop).Path
$env:GIT_WORK_TREE=(Resolve-Path "$PSScriptRoot/../..").Path
$env:PYLON_AGENT='codex'
$pylon=(Resolve-Path "$PSScriptRoot/../.tools/pylon-windows-amd64/pylon.exe" -ErrorAction Stop).Path
Set-Location -LiteralPath "$PSScriptRoot/.."
git status -sb
