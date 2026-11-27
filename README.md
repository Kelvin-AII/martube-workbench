# MarTUBE Pocket Toy Workbench

口袋玩具内容库与可操作的硬件工作台：从收藏中挑选游戏或效果，装进不同外形、不同屏幕的设备，再通过机身按键试玩。

[在线工作台](https://martube-game-library.vercel.app/?v=device1#studio) · [内容库](https://martube-game-library.vercel.app/)

## 功能

- 游戏和素材统一收藏，在工作台收藏夹点击「＋」即可加入设备。
- 功能切换、前移排序和删除；方案自动保存到当前浏览器。
- 口袋机、迷你掌机、苹果壳、鹅卵石四种外壳。
- 方屏、圆屏、横长屏、竖长屏四种屏幕，外壳和屏幕独立选择。
- 真实的机身按键控制、功能菜单、电源、暂停与重开。
- 300 款轻操作游戏；128 项解压内容，包含 100 项附参考来源的市场玩法改编样板。
- 音乐与歌词、场景与生态、生活与情感、视觉组件。
- 手感预设、并排比较、评审与笔记，以及设备方案 JSON、屏幕 PNG 导出。

## 本地运行

这是无构建步骤的 HTML / CSS / ES Modules 项目。需要通过 HTTP 服务访问，不能直接双击完整站点的 HTML。

```sh
python3 -m http.server 8766
```

打开 <http://localhost:8766/#studio>。工作台、收藏和大部分演示可在静态服务下运行；收藏与方案保存在当前浏览器。

共享游戏评论通过可选的服务端代理运行。静态服务器不会执行 `api/reviews.js`；若需要该功能，可部署到 Vercel，并在项目环境变量中配置：

- `SUPABASE_REVIEW_URL`：兼容评论接口的后端地址。
- `SUPABASE_REVIEW_ANON_KEY`：该后端使用的访问配置。

实际环境变量、本地部署信息和用户的浏览器数据不随仓库提供。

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

已完成 JavaScript 语法、JSDOM 和原生 Canvas 功能检查，覆盖统一收藏、机身按键消息桥、模板与屏幕切换、功能增删、手感、保存与导出，并保留原有游戏与解压内容的回归检查。尚未完成真实浏览器布局和实体硬件适配验收。
