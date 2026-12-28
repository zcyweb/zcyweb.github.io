# 达州市耀华中学 · 实用工具

`zcyweb.github.io` 首页是单页入口：页头「达州市耀华中学 / 实用工具」，下方卡片并排（桌面一行 4 张，平板 2×2，手机 1 列；不再有「抽奖系统」标题，也不做左右/上下分区）：

- **01 学生自助抽奖** → `/classic/`：学生自己点击抽奖，可设奖品数量与概率。
- **02 大屏批量抽奖** → `/yaohua2001/`：活动/晚会现场批量开奖，可设奖项等级与人数；右上角角标「新版」。
- **03 星穹对决**（课堂答题游戏，右上角角标「GAME」）：**点卡片任意位置**进入游戏 `/starduel/`；卡片底部两个入口：「图解手册」→ `/starduel/guide.html`、「下载到本地」→ `/starduel/downloads/StarDuel-Offline.zip`（约 73 MB 离线包，解压后双击 HTML 直接玩，无需联网）。
- **04 山海斗场**（课堂答题游戏合集「山海斗场 · 封神攻城」，右上角角标「GAME」）：**点卡片任意位置**进入游戏大厅 `/shanhai/`；卡片底部两个入口：「玩法说明」→ `/shanhai/guide.html`、「下载到本地」→ `/shanhai/downloads/Shanhai-Arena-Offline.zip`（约 47 MB 离线包，解压后双击 `index.html` 直接玩，无需联网）。
- 右下角「软件分享」入口 → `/software/`：相机 FTP 助手、JIZURA 歌词动态视频等小工具。
- **JIZURA 歌词动态视频**（简体中文版 v0.14.2）不占首页卡片，入口在「软件分享」列表第二项（新标签页打开）→ `/jizura/`；输入歌词自动编排文字动画并导出 MP4，歌词与音频不上传；上游 <https://github.com/852wa/JIZURA>（MIT）。

所有文件都是复制到本仓库里的静态文件，不依赖上游仓库在线与否；对方仓库删了也不影响本页。

```
index.html          入口页（四张卡片 + 右下角软件分享）
classic/            学生自助抽奖（气泡舞台，浅色/深色双主题）
yaohua2001/         大屏批量抽奖（星环版，单文件网页，logo 已内嵌）
starduel/           星穹对决（游戏本体 index.html + 教师手册 guide.html + downloads/StarDuel-Offline.zip 离线包 + VERSION + README）
shanhai/            山海斗场 · 封神攻城（大厅 index.html + arena/siege/teacher/hero-workshop.html + guide.html 玩法说明 + assets/ media/ + downloads/Shanhai-Arena-Offline.zip + VERSION + README）
jizura/             歌词动态视频（JIZURA 简体中文版单文件 index.html + LICENSE + README，版本与改动见 jizura/README.md）
software/           软件分享（列表 + 相机 FTP 详情页/截图/下载包 + jizura-icon.png）
scripts/            sync-starduel.sh：手动同步上游星穹对决
scripts/            sync-shanhai.sh：手动构建同步上游山海斗场
scripts/github-workflow-sync-starduel.yml：GitHub Actions 每周自动同步模板（星穹对决）
scripts/github-workflow-sync-shanhai.yml：GitHub Actions 每周自动同步模板（山海斗场）
```

## 以后怎么加东西

- 在 `index.html` 的 `.entries` 里复制一张 `.entry` 卡片，编号顺延；纯跳转卡片用 `<a class="entry" href="...">`，多个入口的用 `<div class="entry">` + `.actions` 里的多个 `<a class="go">`；角标用 `<span class="badge">`（游戏卡用 `badge tag-game` 显示 GAME）。
- 底部 script 里给新卡片加一个数字快捷键。
- 现有快捷键：`1` 学生自助抽奖、`2` 大屏批量抽奖、`3` 星穹对决、`4` 山海斗场。

## 星穹对决的更新

来源：<https://github.com/HiJiQiMao/star-duel-classroom>（当前 5.6.0 / c34caf9）

- 手动：`scripts/sync-starduel.sh`（下载慢时走本机 Clash 代理 `127.0.0.1:7897`），对比后提交推送。
- 自动（可选）：把 `scripts/github-workflow-sync-starduel.yml` 通过 GitHub 网页上传到本仓库 `.github/workflows/sync-starduel.yml`，之后每周一自动比对并同步（当前 PAT 没有 workflow 权限，无法由命令行代传）。

## 山海斗场的更新

来源：<https://github.com/willinzhang/shanhai-arena>（当前 2026.12.08 / ae10a04，MIT 代码许可）

- 手动：`scripts/sync-shanhai.sh`（需要 python3 3.10+；下载慢时走本机 Clash 代理 `127.0.0.1:7897`），脚本会重新构建并比对，有变化才覆盖并重建离线包，之后提交推送。
- 自动（可选）：把 `scripts/github-workflow-sync-shanhai.yml` 上传到 `.github/workflows/sync-shanhai.yml`，每周一自动构建比对。

## 歌词动态视频（JIZURA）的更新

来源：<https://github.com/852wa/JIZURA>（当前 v0.14.2，MIT，作者 hakoniwa）

- 只部署简体中文版单文件：下载上游 `zh-hans/index.html`，把 `canonical` / `og:url` / `hreflang` 改为本站地址，语言下拉里简体中文指向 `./index.html`、其余语言指向上游原版，再覆盖 `jizura/index.html`；细节见 `jizura/README.md`。
- 下载慢时走本机 Clash 代理 `127.0.0.1:7897`，下完关闭 Clash Verge。
- 上游有更新时，软件分享列表里那一行的文案一般无需改动；若版本号变化，同步 `jizura/README.md`、`software/index.html` 的版本号与本节。
