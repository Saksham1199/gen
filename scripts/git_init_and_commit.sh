#!/usr/bin/env bash
set -euo pipefail

# Usage: bash scripts/git_init_and_commit.sh
# Initializes git repo if not already, removes legacy FAISS files if present,
# commits the cleanup with message `chore: remove legacy FAISS artifacts`.

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

if [ -d .git ]; then
  echo "Git repo already initialized"
else
  git init
  echo "Initialized new git repository"
fi

# Remove legacy FAISS artifacts if present
for f in scripts/seed_faiss.py scripts/query_faiss.py lib/vectorStoreFaiss.js; do
  if [ -f "$f" ]; then
    git rm -f "$f" || true
    echo "Removed $f"
  fi
done

git add -A
if git diff --cached --quiet; then
  echo "No changes to commit"
else
  git commit -m "chore: remove legacy FAISS artifacts"
  echo "Committed cleanup"
fi

echo "All done. Push with: git push origin main (or your branch)"
