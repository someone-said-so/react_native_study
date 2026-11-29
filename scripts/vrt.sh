#!/usr/bin/env bash
# 手元と CI で同じものを実行する。引数は playwright test に渡る
set -euo pipefail
cd "$(dirname "$0")/.."

# イメージのブラウザは、@playwright/test と同じ版でないと使えない
version=$(node -p "require('@playwright/test/package.json').version")

STORYBOOK_DISABLE_TELEMETRY=1 npx storybook build --quiet --output-dir storybook-static

docker run --rm --init --ipc=host \
  --platform linux/amd64 \
  --user "$(id -u):$(id -g)" \
  -e CI -e HOME=/tmp \
  -v "$PWD":/work -w /work \
  "mcr.microsoft.com/playwright:v${version}-noble" \
  node node_modules/@playwright/test/cli.js test "$@"
