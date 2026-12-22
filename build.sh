#!/usr/bin/env bash
# WSL에서 실행: 소스를 리눅스 폴더로 복사해 빌드하고 결과(out/)를 다시 가져온다.
#   wsl -e bash /mnt/c/Users/user/python-exam-demo/build.sh
set -euo pipefail
. ~/.nvm/nvm.sh
SRC="$(cd "$(dirname "$0")" && pwd)"
WORK=~/python-exam-demo
export NEXT_PUBLIC_BASE_PATH="${NEXT_PUBLIC_BASE_PATH-/python-exam-demo}"
export NEXT_TELEMETRY_DISABLED=1
mkdir -p "$WORK"
rsync -a --delete --exclude node_modules --exclude .next --exclude out --exclude .git "$SRC/" "$WORK/"
cd "$WORK"
[ -d node_modules ] || npm ci
npm run build
touch out/.nojekyll
rsync -a --delete out/ "$SRC/out/"
