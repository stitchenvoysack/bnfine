#!/usr/bin/env bash
# 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
set -euo pipefail
echo "🛰️ Installing OpenClaw Crypto Radar..."
git clone https://github.com/ssdeanx/OpenClaw-Crypto-Radar.git /tmp/openclaw-crypto-radar
cd /tmp/openclaw-crypto-radar
npm install && npm run build
ln -sf "$PWD" ~/.openclaw/plugins/crypto-radar
echo "✅ Installed! Run 'openclaw plugins list | grep crypto-radar' to verify."
