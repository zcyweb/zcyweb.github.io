# 山海斗场 · 封神攻城（实用工具 · 04）

来源：<https://github.com/willinzhang/shanhai-arena>（作者 willinzhang）
当前版本：见 `VERSION`（第一行构建日期，第二行上游 commit）
许可：程序代码 MIT；角色美术、音效、题库等随附内容的授权见上游 `THIRD_PARTY.md`

| 文件 | 说明 |
| --- | --- |
| `index.html` | 游戏大厅（选择山海斗场 / 封神攻城，另有角色工坊、教师管理入口） |
| `arena.html` | 山海斗场 · 答题擂台 |
| `siege.html` | 封神攻城 · 商周攻城战 |
| `teacher.html` | 教师管理（题包导入、游戏出题设置） |
| `hero-workshop.html` | 角色工坊（擂台英雄 / 攻城主将） |
| `guide.html` | 本站写的玩法说明（离线可打开） |
| `assets/` `media/` | 构建出的图片素材与演示视频（约 43 MB + 2.7 MB），与 HTML 保持同目录 |
| `downloads/Shanhai-Arena-Offline.zip` | 离线压缩包（约 47 MB）：解压后双击 `index.html` 即可离线玩；内含 MIT 许可证与 `THIRD_PARTY-zh.md` |
| `VERSION` | 从上游同步时记录的日期与 commit |

## 怎么更新

页面是上游源码构建出来的静态站（`python3 tools/build_pages.py`）：

- **手动（本地）**：`scripts/sync-shanhai.sh`（需要 python3 3.10+；直连慢时先打开 Clash Verge，脚本走 `127.0.0.1:7897`）。脚本会克隆上游、重新构建、与 `shanhai/` 逐文件比对，有变化才覆盖并重建离线包。
- **自动（可选）**：把 `scripts/github-workflow-sync-shanhai.yml` 经 GitHub 网页上传为仓库的 `.github/workflows/sync-shanhai.yml`，之后每周一自动构建比对、有变化才提交并重建离线包。
- 本机 WorkBuddy 的每周同步任务同时调用 `sync-starduel.sh` 与 `sync-shanhai.sh`。

## 说明

- 静态版（本站）仅支持单人挑战电脑与双人同屏，题包/角色保存在浏览器本地；局域网联机对战与攻城媒体题需要在上游源码目录运行 `python3 outputs/联机服务/serve.py`（Python 标准库）。
- 每次同步新版本都会在 git 历史里多存一份约 95 MB 的文件（静态站 + 离线包），仓库体积会逐步增长；GitHub Pages 站点建议控制在 1 GB 以内。
- 下载走本站 GitHub Pages（与页面同源），离线包约 47 MB，支持断点续传/下载工具。
