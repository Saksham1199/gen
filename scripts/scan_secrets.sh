#!/usr/bin/env bash
# Simple grep-based secrets scan (quick heuristic)
# Usage: bash scripts/scan_secrets.sh

set -euo pipefail

echo "Scanning repository for potential secrets (simple grep)..."
# Exclude node_modules, .git, .next, and prisma migrations
grep -r -n -E "(api_key|secret|password|PRIVATE_KEY|SECRET_KEY|sk-|pk_live_)" --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=.next --exclude-dir=prisma/migrations . || true

echo "Scan complete. This is a heuristic search — review matches manually."