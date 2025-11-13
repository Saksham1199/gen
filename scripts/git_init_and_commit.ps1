param()

Write-Host "Initializing git repo and committing FAISS cleanup (PowerShell)"
$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $root

if (Test-Path .git) {
  Write-Host "Git repo already initialized"
} else {
  git init
  Write-Host "Initialized new git repository"
}

$files = @('scripts/seed_faiss.py','scripts/query_faiss.py','lib/vectorStoreFaiss.js')
foreach ($f in $files) {
  if (Test-Path $f) {
    git rm -f $f
    Write-Host "Removed $f"
  }
}

git add -A
$diff = git diff --cached --name-only
if (-not $diff) {
  Write-Host "No changes to commit"
} else {
  git commit -m "chore: remove legacy FAISS artifacts"
  Write-Host "Committed cleanup"
}

Write-Host "Done. Push with: git push origin main (or your branch)"
