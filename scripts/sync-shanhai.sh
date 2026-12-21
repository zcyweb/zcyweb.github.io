#!/usr/bin/env bash
# 手动同步上游 willinzhang/shanhai-arena → shanhai/（两款游戏、教师管理、角色工坊、离线压缩包）
# 用法：scripts/sync-shanhai.sh
# 需要 python3（3.10+）与 zip/unzip；直连 GitHub 慢时会自动尝试本机 Clash 代理 127.0.0.1:7897（需先打开 Clash Verge）。

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

UPSTREAM="https://github.com/willinzhang/shanhai-arena.git"
if nc -z -w 1 127.0.0.1 7897 2>/dev/null; then
  export https_proxy="http://127.0.0.1:7897" http_proxy="http://127.0.0.1:7897"
  echo "使用本机代理 127.0.0.1:7897"
else
  echo "未检测到代理，尝试直连（若失败请先打开 Clash Verge）"
fi

git clone --depth 1 "$UPSTREAM" "$TMP/upstream"
COMMIT="$(git -C "$TMP/upstream" rev-parse --short HEAD)"
DATE="$(git -C "$TMP/upstream" log -1 --format=%cd --date=format:%Y.%m.%d)"

# 用上游最新源码构建静态试玩站（与上游 gh-pages 分支内容一致）
(cd "$TMP/upstream" && python3 -B tools/build_pages.py "$TMP/pages")
rm -f "$TMP/pages/.nojekyll"

SHANHAI="$ROOT/shanhai"
PAGES="index.html arena.html siege.html teacher.html hero-workshop.html assets media"

CHANGED=0
for item in $PAGES; do
  if ! diff -rq "$TMP/pages/$item" "$SHANHAI/$item" >/dev/null 2>&1; then
    CHANGED=1
    break
  fi
done

if [ "$CHANGED" -eq 0 ]; then
  echo "山海斗场已是最新（${DATE}，上游 ${COMMIT}）"
  exit 0
fi

for item in $PAGES; do
  rm -rf "${SHANHAI:?}/$item"
  cp -R "$TMP/pages/$item" "$SHANHAI/$item"
done
printf '%s\n%s\n' "$DATE" "$COMMIT" > "$SHANHAI/VERSION"

# 重建离线压缩包（固定文件名 Shanhai-Arena-Offline.zip，解压后双击 index.html 即可离线玩）
NAME="Shanhai-Arena-Offline"
STAGE="$TMP/pkg/$NAME"
mkdir -p "$STAGE" "$SHANHAI/downloads"
for item in $PAGES; do
  cp -R "$SHANHAI/$item" "$STAGE/$item"
done
cp "$TMP/upstream/LICENSE" "$STAGE/LICENSE"
cp "$TMP/upstream/THIRD_PARTY.md" "$STAGE/THIRD_PARTY-zh.md"
cat > "$STAGE/README.txt" <<EOF
山海斗场 · 封神攻城（课堂答题游戏合集）
==========================================

1. 解压后双击 index.html，用 Edge / Chrome 打开即可离线游玩，无需联网。
   - index.html          游戏大厅：选择「山海斗场」（答题擂台）或「封神攻城」（商周攻城战）
   - arena.html          山海斗场
   - siege.html          封神攻城
   - teacher.html        教师管理（题库导入、题包、游戏设置）
   - hero-workshop.html  角色工坊
   - assets/  media/     游戏素材与演示视频，请保持与 HTML 在同一目录

2. 玩法：支持单人挑战电脑、双人同屏；题库、题包、角色保存在这台电脑的浏览器里。
   换电脑时可在教师管理中用导出的题包文件带走；详细说明见：
   https://zcyweb.github.io/shanhai/guide.html

3. 原作者：willinzhang  https://github.com/willinzhang/shanhai-arena
   程序代码采用 MIT 许可证（见 LICENSE）；随附角色美术、音效、题库等内容的
   授权说明见 THIRD_PARTY-zh.md。
   本离线包仅重新打包，未改动游戏内容。（版本 ${DATE} / ${COMMIT}）
EOF
rm -f "$SHANHAI/downloads/Shanhai-Arena-Offline.zip"
(cd "$TMP/pkg" && zip -9 -q -r "$SHANHAI/downloads/Shanhai-Arena-Offline.zip" "$NAME")
unzip -t -q "$SHANHAI/downloads/Shanhai-Arena-Offline.zip"

cd "$ROOT"
echo "已同步到 ${DATE}（上游 ${COMMIT}），检查后提交："
git status --short shanhai/
