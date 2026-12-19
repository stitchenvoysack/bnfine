#!/usr/bin/env bash
# 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
set -euo pipefail
VERSION="${1:-$(node -e "console.log(require('./package.json').version)")}"
echo "Packaging openclaw-crypto-radar v$VERSION for marketplace..."
# Create clean tarball
tar -czf "openclaw-crypto-radar-$VERSION.tar.gz" \
  --exclude=node_modules \
  --exclude=data \
  --exclude=coverage \
  --exclude=.git \
  --exclude=.github \
  --exclude=src \
  --exclude=*.test.ts \
  dist/ openclaw.plugin.json package.json README.md LICENSE
echo "Created: openclaw-crypto-radar-$VERSION.tar.gz"
echo "To publish: clawhub package publish your-org/openclaw-crypto-radar"
