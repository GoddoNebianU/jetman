# JETMAN · 单兵喷气试飞

[English](README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Canvas 2D](https://img.shields.io/badge/Canvas-2D-E34F26)](https://developer.mozilla.org/docs/Web/API/Canvas_API)
[![Web Audio](https://img.shields.io/badge/Web_Audio-synth-8B5CF6)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)

一个单键喷气滑翔的街机小游戏：飞行器自动向前，按住喷气抬升，松开后随重力滑翔，穿过吊装闸架之间的缝隙，别碰钢梁、天顶或地面。界面默认英文，可一键切换 EN / 中文；飞行画面全部由 Canvas 2D 程序化绘制，音效全部由 Web Audio 合成，最终构建为不含任何图片或音频素材文件的 Vite 静态站点。

**在线试玩：** <https://goddonebianu.github.io/jetman/>（GitHub Pages，由 `main` 自动部署）。

## 功能

- **单键飞行** — 按住 `空格`、`W`、`↑` 或画面喷气，松开即滑翔；没有单独的跳跃或刹车键。
- **英文优先，中文随时可切** — 开始、暂停、结算、胜利四张卡片上都有可见的 `EN / 中文` 开关。全部菜单、HUD 标签、结算文案、读屏播报、页面标题和 ARIA 标签立即切换；选择写入 `localStorage`，`document.documentElement.lang` 在 `en` 与 `zh-CN` 之间同步。
- **程序化吊装区** — 远近两层城市剪影、距离标柱、铆接钢梁、警示斜纹和纸面颗粒逐帧绘制；游戏包内没有图片或音频文件。
- **随机闸架** — 吊顶与地面钢梁随距离收窄；开头几组之后还会出现单侧封闭的顶梁与地梁。
- **速度递进** — 起飞速度 300 px/s，随距离加速，上限 590 px/s；HUD 同时显示距离、空速与右侧高度标尺。
- **1,000 m 航线** — 飞满航线触发独立的「试飞完成」卡片；中途撞毁则显示撞击原因与最远纪录。
- **合成音效** — 引擎低频、风噪、每 100 m 提示音、撞击声和三音胜利提示全部由 Web Audio 现场生成；可静音并记住偏好。
- **即时反馈** — 擦缝而过会溅出火星，撞毁时爆发烟雾与火花；`prefers-reduced-motion` 下减少粒子并关闭屏幕震动。
- **暂停与重开** — `P` / `Esc` 冻结高度与距离；任意结算卡片出现 700 ms 后按 `空格` 即可重开。
- **本地纪录** — 最远距离存于 `jetman.best`；声音与语言分别使用 `jetman.sound`、`jetman.lang`。
- **响应式与可访问性** — 触屏指针按住即喷气，键盘焦点可见，状态变化写入 live region，画布带说明性标签。

## 画面

开始卡片：语言开关、操作说明与本地纪录。

![JETMAN 开始页](screenshots/ready-zh.webp)

试飞中：距离 / 空速读数、高度标尺与第一组吊装闸架。

![JETMAN 试飞画面](screenshots/gameplay-zh.webp)

结算卡片：撞击原因、本次距离与纪录状态。

![JETMAN 结算页](screenshots/game-over-zh.webp)

同一页面切回英文时，标题、说明、按钮与 HUD 会一起更新。

![JETMAN 英文开始页](screenshots/ready.webp)

## 操作

| 输入 | 功能 |
| --- | --- |
| `空格` / `W` / `↑`（按住） | 喷气抬升 |
| 松开按键 | 停止喷气，随重力滑翔 |
| 鼠标 / 触屏按住画面 | 喷气抬升 |
| `P` / `Esc` | 暂停 / 继续 |
| 结算卡片出现 700 ms 后按 `空格` | 重新试飞 |
| `EN` / `中文` | 立即切换整个界面语言 |
| 暂停、声音按钮 | 暂停、静音切换 |

窗口失焦会松开正在按住的喷气；标签页隐藏时还会暂停进行中的试飞。暂停页同时提供继续与重新开始，不必等撞毁再重开。

## 语言

界面默认英文。`src/i18n.ts` 中的小型类型化字典保存全部 EN / ZH 文案；静态标记使用 `data-i18n`、`data-i18n-html`、`data-i18n-aria-label`、`data-i18n-content`，游戏逻辑则通过 `t()` 处理撞击原因、结算、播报和按钮状态。

切换语言会：

1. 立即更新全部可见界面、页面标题、meta description 与 ARIA 标签。
2. 把 `<html lang>` 设为 `en` 或 `zh-CN`。
3. 写入 `jetman.lang`；若暂停、结算或胜利卡片正打开，其中的动态文案也会同步刷新。
4. 通过 polite live region 播报新的语言。

## 规则与手感

| 项目 | 数值 |
| --- | ---: |
| 重力 | 1200 px/s² |
| 喷气推力 | 2400 px/s² |
| 上升 / 下落速度上限 | -600 / 650 px/s |
| 前进速度 | 起飞 300 px/s，上限 590 px/s |
| 距离换算 | 10 px = 1 m；HUD 空速按 speed × 0.36 换算为 km/h |
| 飞行器碰撞半径 | 13 px |
| 闸架宽度 | 46 px |
| 缝隙高度 | 248 px 起，随距离收窄至 162 px；最低 120 px |
| 生成间距 | 500 px 起，随距离缩短至 340 px 基准（0.94–1.08 倍抖动） |
| 近失判定 | 通过时与缝隙边缘间隙小于 10 px |
| 航线长度 | 1,000 m |

第一组闸架是教学门：缝隙固定为 240–276 px，居中生成。每 100 m 播放提示音并浮出距离标记。飞满 1,000 m 时本次试飞结束并弹出完成卡片。

## 视觉

界面是一张印刷的试飞记录卡，而不是科幻 HUD：

- 纸底 `#e9e0cc`、墨 `#1a1814`、朱红 `#b03a14`；亮橙 `#d9572b` 只给喷焰、警示条和近失火星。
- 1 px 墨线、2 px 圆角、硬偏移阴影；没有渐变按钮、辉光、毛玻璃或胶囊标签。
- 标题使用窄体系统无衬线，读数使用等宽字体栈；不加载 Web Font。
- 画布上覆盖 `feTurbulence` 纸面颗粒；`prefers-reduced-motion` 下关闭抖动并减少粒子。
- 设计令牌集中在 `src/style.css` 的 `:root`，Canvas 渲染读取同一组颜色变量。

## 技术栈

| 层 | 选择 |
| --- | --- |
| 包管理 / 脚本 | [Bun](https://bun.sh) 1.4 |
| 开发服务器与打包 | [Vite](https://vite.dev) 8.4（`base: './'`） |
| 语言 | TypeScript 5.9（`strict`、`noUncheckedIndexedAccess`） |
| 渲染 | Canvas 2D，单个 `requestAnimationFrame` 循环 |
| 样式 | 原生 CSS，无框架、无预处理器 |
| 音频 | Web Audio API：噪声缓冲、双二阶滤波、振荡器 |
| 界面文案 | `src/i18n.ts` 中的小型双语字典 |
| 状态 | 内存状态机 + `localStorage` |
| 部署 | GitHub Actions → GitHub Pages |
| 依赖 | 仅 `vite` 与 `typescript` 两个开发依赖 |

## 快速开始

环境要求：**Bun 1.4+**。

```bash
bun install
bun run dev
```

打开 <http://localhost:3000>。Vite 直接托管 TypeScript 与 CSS 入口并热更新。

生产构建与本地预览：

```bash
bun run build
bun run preview
```

`bun run preview` 同样监听 `3000` 端口。构建使用 `base: './'`，生成的 `dist/index.html` 引用 `./assets/...`，因此可以直接部署在 GitHub Pages 的项目子路径下。

## 常用脚本

```bash
bun run dev       # Vite 开发服务器，端口 3000
bun run build     # 生成 dist/ 静态站点
bun run preview   # 预览构建结果，端口 3000
bun run start     # preview 的别名
bun run check     # tsc --noEmit
```

## 部署到 GitHub Pages

`.github/workflows/pages.yml` 在每次推送到 `main` 或手动触发时运行：

1. 使用 `bun install --frozen-lockfile` 安装依赖。
2. 执行 `bun run check` 与 `bun run build`。
3. 用 `actions/upload-pages-artifact` 上传 `dist/`。
4. 用 `actions/deploy-pages` 发布。

工作流拥有 `pages: write` 与 `id-token: write` 权限，使用 `github-pages` 环境；仓库的 Pages 来源为 GitHub Actions。发布地址为 <https://goddonebianu.github.io/jetman/>。

## 项目结构

```text
.
├── index.html              # 舞台、HUD、开始 / 暂停 / 结算 / 胜利卡片
├── vite.config.ts          # base: './'，开发与预览端口 3000
├── src/
│   ├── game.ts             # 循环、物理、闸架生成、Canvas 绘制、音频
│   ├── i18n.ts             # EN / ZH 字典、DOM 应用与持久化
│   └── style.css           # 设计令牌、卡片、HUD、响应式与 reduced-motion
├── screenshots/            # 1440×900 的英文与中文真实运行截图
├── .github/workflows/
│   └── pages.yml           # GitHub Pages 构建与部署
├── package.json
└── tsconfig.json
```

## 实现要点

- **世界比例** — 相机只沿 X 轴前进，障碍与飞行器共享世界坐标；窗口缩放按比例重映射高度，不重置进行中的试飞。
- **帧率无关** — `dt` 上限 50 ms，避免切换标签页后瞬移穿墙。
- **对象复用** — 喷气粒子上限 280，超出后从头部裁剪；障碍离开相机 140 px 后移除。
- **克制的 DOM 写入** — 只有整数米或整数 km/h 变化时才更新距离与空速文本。
- **无游戏素材** — 火焰、烟雾、城市剪影、钢梁纹理、警示条和粒子全部是逐帧路径与矩形绘制。
- **文案与逻辑分离** — 撞击原因保存为消息键而不是显示字符串，因此结算卡片打开时切换语言也能正确重绘。

## 验证

2026-12-13 在 Bun 1.4.5、Vite 8.4.2、TypeScript 5.9.3 下实测：

```text
$ bun run check
$ tsc --noEmit                    # 无输出，退出码 0

$ bun run build
vite v8.4.2 building client environment for production...
✓ 6 modules transformed.
dist/index.html                   8.34 kB │ gzip:  2.28 kB
dist/assets/index-4CCmWxBD.css   10.20 kB │ gzip:  3.03 kB
dist/assets/index-BknqmJ3Y.js    27.57 kB │ gzip: 10.29 kB
✓ built in 187ms
```

在 1440×900 的 headless Chromium 中检查：

- 首次加载为 `<html lang="en">`、英文标题，本地纪录显示 `None yet`。
- 开始页开关把所有可见文案切成中文，`lang="zh-CN"`，写入 `jetman.lang=zh`，刷新后仍保持中文；切回英文同样即时生效。
- 暂停与结算卡片都带语言开关；标题、按钮、撞击原因、纪录标签、HUD 标签以及声音 / 暂停按钮状态会原地更新。
- 胜利卡片通过临时调低航线阈值完成 UI 验证，随后恢复为 1,000 m 并重新构建。
- 截图均为构建后站点的真实 headless 截图；英文与中文图片都在 20 KB 以内。

仓库没有自动化测试套件；回归检查就是类型检查、生产构建，以及一次完整的开始 → 喷气 → 暂停 → 继续 → 撞击 → 重开流程和上面的语言检查。

已知限制：

- 纪录与偏好只存在本机；没有后端、账号或排行榜。
- 受浏览器自动播放策略限制，音效需要一次用户手势才能启动。
- 布局按横屏设计；极窄竖屏下开始卡片会占据下半屏，但仍可正常游玩。
- GitHub Pages 只托管静态文件，没有服务端运行时。

## 许可证

[MIT](./LICENSE) © 2026 GoddoNebianU
