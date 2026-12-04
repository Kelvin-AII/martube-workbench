# MarTUBE Pocket Toy Workbench

MarTUBE 口袋玩具设计工作台。浏览游戏与交互素材、组合设备外形和屏幕，并使用机身按键试玩。

[在线工作台](https://martube-workbench.vercel.app/#design) · [游戏交互库](https://martube-workbench.vercel.app/#library/games) · [方案库](https://martube-workbench.vercel.app/#designs)

## 功能

- 素材库包含游戏交互库、外形和画面与手感。游戏交互库包含经典小游戏、像素游戏、功能和工具模块、吉蛙、Pingu、网络新增、奇思妙想与锦鲤系列。
- 设计工作台在同一页选择素材和预览设备。支持装入、排序、移除，切换设备外壳和屏幕，并使用机身按键试玩。
- 方案库提供底稿和本机保存的方案，可继续设计。工作台支持导出设备方案 JSON 和屏幕 PNG。
- 奇思妙想提供摄像头手势、赛博圣杯和牛马鼓励器。手势识别使用本地模型，由用户开启摄像头后运行。

## 本地运行

项目使用 HTML、CSS 和 ES Modules，无需构建。在仓库根目录启动 HTTP 服务：

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

打开 <http://127.0.0.1:8766/#library/games> 浏览素材，或进入 <http://127.0.0.1:8766/#design> 搭建设备。方案和工具设置保存在当前浏览器。

## 目录

| 路径 | 内容 |
|---|---|
| `index.html`、`materials/portal.js` | 内容库入口与导航 |
| `materials/workbench.js`、`workbench.css` | 硬件模板、功能组装与控制 |
| `materials/favorites.js` | 游戏与素材收藏的统一读取和同步 |
| `materials/game-index.js` | 原有 300 款游戏的元数据 |
| `games.html`、`app.js`、`arcade/` | 原游戏播放器与游戏实现 |
| `materials/sensory-*.js`、`market-*.js` | 解压交互、手感和来源 |
| `api/reviews.js` | 可选的共享评论代理 |
| `DEVICE_WORKBENCH.md` | 工作台行为、保存格式与验证说明 |
| `MARKET_RESEARCH.md` | 100 项新增解压题材与参考来源 |

修改游戏元数据后重新生成索引：

```sh
node scripts/build-game-index.mjs
```

## 来源与授权说明

部分游戏由 ABA Games / Kenta Cho 的开源作品改编。原有 MIT 许可和来源列表保留在 [`arcade/collection/LICENSES.txt`](arcade/collection/LICENSES.txt) 与 [`credits.html`](arcade/collection/credits.html)，使用相关内容时请保留这些声明。

市场参考链接用于说明交互题材。本站解压样板为原创小屏改编，不代表第三方原作移植或素材授权；具体来源见采集清单。公开仓库可见性本身不改变第三方内容原有的许可。

## 验证范围

已在 Chrome 检查游戏、解压和普通动效的收藏与添加、游戏按键、Pingu 3D 揉捏与换球、屏幕切换、配方、刷新恢复及桌面和窄屏布局。设备外壳为网页预览模型，真机适配仍待验证。
