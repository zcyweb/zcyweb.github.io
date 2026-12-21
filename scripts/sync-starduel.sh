#!/usr/bin/env bash
# 手动同步上游 HiJiQiMao/star-duel-classroom → starduel/
# 用法：scripts/sync-starduel.sh
# 直连 GitHub 慢时会自动尝试本机 Clash 代理 127.0.0.1:7897（需先打开 Clash Verge）。

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

UPSTREAM="https://github.com/HiJiQiMao/star-duel-classroom.git"
if nc -z -w 1 127.0.0.1 7897 2>/dev/null; then
  export https_proxy="http://127.0.0.1:7897" http_proxy="http://127.0.0.1:7897"
  echo "使用本机代理 127.0.0.1:7897"
else
  echo "未检测到代理，尝试直连（若失败请先打开 Clash Verge）"
fi

git clone --depth 1 "$UPSTREAM" "$TMP/upstream"

NEW="$(node -p 'require(process.argv[1]).version' "$TMP/upstream/package.json")"
COMMIT="$(git -C "$TMP/upstream" rev-parse --short HEAD)"

cp "$TMP/upstream/index.html" "$ROOT/starduel/index.html"
GUIDE="$(ls "$TMP"/upstream/00-星穹对决-NOVA-*.html | head -1)"
cp "$GUIDE" "$ROOT/starduel/guide.html"
printf '%s\n%s\n' "$NEW" "$COMMIT" > "$ROOT/starduel/VERSION"

cd "$ROOT"
if git diff --quiet -- starduel/index.html starduel/guide.html; then
  echo "星穹对决已是最新（$NEW，上游 $COMMIT）"
  exit 0
fi

echo "已同步到 $NEW（上游 $COMMIT），检查后提交："
git status --short starduel/
