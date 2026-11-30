# MarTUBE Pocket Toy Workbench

口袋玩具内容库与可操作的硬件工作台：从收藏中挑选游戏或效果，装进不同外形、不同屏幕的设备，再通过机身按键试玩。

[在线工作台](https://martube-workbench.vercel.app/#studio/round) · [像素游戏](https://martube-workbench.vercel.app/#library/games/pixel) · [审美吉蛙](https://martube-workbench.vercel.app/#library/games/jiwa)

## 功能

- 游戏、解压和动效统一收藏。试玩时可以直接加入工作台，也可从收藏夹点「＋」装入设备。
- 功能切换、前移排序和删除；方案自动保存到当前浏览器。
- 口袋机、迷你掌机、苹果壳、鹅卵石和两款 Pingu 捏捏机外壳。
- 方屏、圆屏、横长屏、竖长屏四种屏幕，外壳和屏幕独立选择。
- 可点击的预览机身按键支持游戏控制、功能切换、菜单、电源、暂停与重开。
- Pingu 3D 捏捏球沿用本地原型的六款模型，支持直接拖动揉捏、旋转、换球和复位。
- 游戏库包含原有 300 款小游戏、10 款像素游戏和 10 个吉蛙玩法。Pingu 捏捏机的换壁纸、流沙、转盘、音量和六款捏捏球可独立加入设备。
- 音乐与歌词、场景与生态、生活与情感、视觉组件。
- 手感预设、并排比较、评审与笔记，以及设备方案 JSON、屏幕 PNG 导出。

## 本地运行

这是无构建步骤的 HTML / CSS / ES Modules 项目。需要通过 HTTP 服务访问，不能直接双击完整站点的 HTML。

```sh
python3 -m http.server 8766
```

打开 <http://localhost:8766/#studio>。首次体验可打开 <http://localhost:8766/#studio/pingu> 加载 Pingu 配方。工作台、收藏和大部分演示可在静态服务下运行；收藏与方案保存在当前浏览器。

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

已在 Chrome 检查游戏、解压和普通动效的收藏与添加、游戏按键、Pingu 3D 揉捏与换球、屏幕切换、配方、刷新恢复及桌面和窄屏布局。设备外壳为网页预览模型，真机适配仍待验证。
