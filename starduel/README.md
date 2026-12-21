# 星穹对决 NOVA（课间游戏 · 01）

来源：<https://github.com/HiJiQiMao/star-duel-classroom>（作者 HiJiQiMao）
当前版本：见 `VERSION`（第一行版本号，第二行上游 commit）

| 文件 | 说明 |
| --- | --- |
| `index.html` | 游戏本体，单文件自包含（约 58 MB，题库、音效、素材全在内） |
| `guide.html` | 教师图解手册（约 21 MB，可离线打开） |
| `VERSION` | 从上游同步时记录的版本号与 commit |

## 怎么更新

页面不需要构建，上游出新版时只需要替换 `index.html` 和 `guide.html`：

- **自动（可选）**：把 `scripts/github-workflow-sync-starduel.yml` 经 GitHub 网页上传为仓库的 `.github/workflows/sync-starduel.yml`，之后每周一自动拉取上游比对，文件有变化才会提交一次，并更新 `VERSION`。
- **手动（本地）**：`scripts/sync-starduel.sh`，直连慢时先打开 Clash Verge（脚本走 `127.0.0.1:7897`），同步完再提交推送。

## 说明

- 上游仓库根目录没有附带开源许可证（`licenses/` 里只有字体、Three.js 等第三方许可）；这里是校内站点直接引用公开网页内容，如果作者有异议可把首页游戏卡片改回外链。
- 每次同步新版本都会在 git 历史里多存一份约 80 MB 的文件，仓库体积会逐步增长；GitHub Pages 站点建议控制在 1 GB 以内。
