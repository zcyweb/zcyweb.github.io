# JIZURA 字面 · 歌词动态视频制作工具（简体中文版）

- 在线地址：<https://zcyweb.github.io/jizura/>
- 上游项目：<https://github.com/852wa/JIZURA>（作者 hakoniwa，MIT 许可）
- 上游原版：<https://852wa.github.io/JIZURA/zh-hans/>
- 本目录版本：v0.14.2（2026-12-28 部署）

## 文件

| 文件 | 说明 |
|---|---|
| `index.html` | 中文版应用本体（上游构建产物，单文件自包含，约 4 MB） |
| `LICENSE` | 上游 MIT 许可证原文（版权归原作者 hakoniwa） |

## 相对上游原版做过的改动

仅改页面头部与语言切换链接，应用代码、特效与文案未动：

1. `canonical`、`og:url`、`hreflang="zh-Hans"` 改为本站地址 `https://zcyweb.github.io/jizura/`，并移除指向上游其他语言的 `hreflang`。
2. 页内语言下拉：简体中文留在本站（`./index.html`），其余语言跳转上游原版对应语言页。
3. 页面底部的项目链接、作者链接仍指向上游 GitHub 与原站。

## 使用说明

- 纯前端运行：歌词、音频、视频导出全部在浏览器本地完成，不上传服务器。
- 字体从 Google Fonts 按需加载；网络访问不到时会自动退回本机字体，功能不受影响。
- MP4 导出依赖 WebCodecs，推荐 Chrome / Edge；Safari 16.4+、Firefox 130+ 也可用。
- 输出视频（MP4 / PNG）的权利归制作者所有，可自由使用；歌词与音乐的版权归各自权利人。

## 更新方法

1. 从上游下载新的 `zh-hans/index.html`（`https://raw.githubusercontent.com/852wa/JIZURA/main/zh-hans/index.html`）。
2. 按上面「改动」一节重新替换 `canonical` / `og:url` / `hreflang` 和语言下拉的链接。
3. 覆盖本目录 `index.html`，提交推送即可。
