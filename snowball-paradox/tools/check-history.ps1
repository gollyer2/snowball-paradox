# Show attribution without printing session identifiers, user prompts or other projects.
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../..").Path
$gitdir=(Resolve-Path "$PSScriptRoot/../.tools/history.git").Path
$profiles=@("$HOME/.hypolayer/pylon-records.json","$PSScriptRoot/../.tools/offline/.hypolayer/pylon-records.json")
$records=@{}
foreach($path in $profiles){
 if(Test-Path -LiteralPath $path){
  $file=Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
  foreach($entry in $file.repos.$root){
   if($entry.branch -eq 'codex/snowball-paradox' -and $entry.agent -eq 'codex'){
    $records[$entry.commit]=$entry
   }
  }
 }
}
$hashes=git --git-dir=$gitdir rev-list --reverse codex/snowball-paradox
$first=$null
foreach($hash in $hashes){
 $record=$records[$hash]
 if($record.sessionId -and !$first){$first=$record.sessionId}
 [PSCustomObject]@{Commit=$hash.Substring(0,7);CodexLink=[bool]($record.sessionId -and $record.sessionId -eq $first -and $record.promptUuid);Prompts=$record.prompts.Count}
}
