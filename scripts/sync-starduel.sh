#!/usr/bin/env bash
# 手动同步上游 HiJiQiMao/star-duel-classroom → starduel/（游戏、教师手册、离线压缩包）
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
STARDUEL="$ROOT/starduel"

cp "$TMP/upstream/index.html" "$TMP/index.new.html"
GUIDE="$(ls "$TMP"/upstream/00-星穹对决-NOVA-*.html | head -1)"
# 7.0 起上游把 00-…教师图解手册.html 改成了 867 字节的跳转页（指向 ./使用手册.html），
# 真正自包含的单文件手册是同目录的 使用手册.html，这里自动识别并改用它
if [ "$(wc -c < "$GUIDE" | tr -d '[:space:]')" -lt 2048 ] && [ -f "$TMP/upstream/使用手册.html" ]; then
  GUIDE="$TMP/upstream/使用手册.html"
fi
cp "$GUIDE" "$TMP/guide.new.html"

if cmp -s "$TMP/index.new.html" "$STARDUEL/index.html" && cmp -s "$TMP/guide.new.html" "$STARDUEL/guide.html"; then
  echo "星穹对决已是最新（${NEW}，上游 ${COMMIT}）"
  exit 0
fi

mv "$TMP/index.new.html" "$STARDUEL/index.html"
mv "$TMP/guide.new.html" "$STARDUEL/guide.html"
printf '%s\n%s\n' "$NEW" "$COMMIT" > "$STARDUEL/VERSION"

# 重建离线压缩包（固定文件名 StarDuel-Offline.zip，解压后双击 HTML 即可离线玩）
NAME="StarDuel-Offline-$NEW"
STAGE="$TMP/pkg/$NAME"
mkdir -p "$STAGE" "$STARDUEL/downloads"
cp "$STARDUEL/index.html" "$STAGE/$NAME.html"
cp "$TMP/upstream/使用说明.txt" "$STAGE/USAGE-zh.txt" 2>/dev/null || true
printf '%s\n' \
  "星穹对决 NOVA $NEW · 课堂答题游戏" \
  "================================" \
  "" \
  "1. 解压后双击 $NAME.html，用 Edge / Chrome 打开即可离线游玩，无需联网。" \
  "2. 题库、班级名单、成绩记录保存在这台电脑的浏览器里；换电脑前请用游戏内的导出/备份功能带走。" \
  "3. 玩法与课堂操作见在线图解手册：https://zcyweb.github.io/starduel/guide.html" \
  "   （同目录 USAGE-zh.txt 是原作者的中文使用说明）" \
  "4. 原作者：HiJiQiMao  https://github.com/HiJiQiMao/star-duel-classroom" \
  "   本离线包仅重命名并打包，未改动游戏内容。" > "$STAGE/README.txt"
rm -f "$STARDUEL/downloads/StarDuel-Offline.zip"
(cd "$TMP/pkg" && zip -9 -q -r "$STARDUEL/downloads/StarDuel-Offline.zip" "$NAME")
unzip -t -q "$STARDUEL/downloads/StarDuel-Offline.zip"

cd "$ROOT"
echo "已同步到 ${NEW}（上游 ${COMMIT}），检查后提交："
git status --short starduel/
