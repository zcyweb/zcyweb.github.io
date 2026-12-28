# 星穹对决 NOVA（实用工具 · 03）

来源：<https://github.com/HiJiQiMao/star-duel-classroom>（作者 HiJiQiMao）
当前版本：见 `VERSION`（第一行版本号，第二行上游 commit）

| 文件 | 说明 |
| --- | --- |
| `index.html` | 游戏本体，单文件自包含（约 99 MB，题库、音效、素材全在内） |
| `guide.html` | 教师使用手册（7.0 起上游改名为 `使用手册.html`，约 34 MB，可离线打开；同步脚本自动识别上游的跳转页并取真手册） |
| `downloads/StarDuel-Offline.zip` | 离线压缩包（约 73 MB）：解压后双击 `StarDuel-Offline-<版本>.html` 即可离线玩；内含 `README.txt` 与上游 `USAGE-zh.txt` |
| `VERSION` | 从上游同步时记录的版本号与 commit |

## 怎么更新

页面不需要构建，上游出新版时替换 `index.html`、`guide.html`，并重建离线压缩包：

- **自动（可选）**：把 `scripts/github-workflow-sync-starduel.yml` 经 GitHub 网页上传为仓库的 `.github/workflows/sync-starduel.yml`，之后每周一自动拉取上游比对，有变化才提交并重建离线包。
- **手动（本地）**：`scripts/sync-starduel.sh`，直连慢时先打开 Clash Verge（脚本走 `127.0.0.1:7897`），同步完再提交推送。
- 本机 WorkBuddy 里另有每周一 10:00 的自动同步任务，调用的是同一个脚本。

## 说明

- 上游仓库根目录没有附带开源许可证（`licenses/` 里只有字体、Three.js 等第三方许可）；这里是校内站点直接引用公开网页内容，如果作者有异议可把首页游戏卡片改回外链。
- 每次同步新版本都会在 git 历史里多存一份约 200 MB 的文件（游戏 + 手册 + 压缩包），仓库体积会逐步增长；GitHub Pages 站点建议控制在 1 GB 以内。
- 下载走的是本站 GitHub Pages（与页面同源），压缩包约 73 MB，比直接加载 99 MB 的单页 HTML 小一圈，且支持断点续传/下载工具；完整解压后无需联网即可游玩。
