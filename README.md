# JETMAN · 单兵喷气试飞

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Canvas 2D](https://img.shields.io/badge/Canvas-2D-E34F26)](https://developer.mozilla.org/docs/Web/API/Canvas_API)
[![Web Audio](https://img.shields.io/badge/Web_Audio-synth-8B5CF6)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)

一个单键喷气滑翔的街机小游戏：飞行器自动向前，按住喷气抬升，松开后随重力滑翔，穿过吊装闸架之间的缝隙，别碰钢梁、天顶或地面。飞行画面全部由 Canvas 2D 程序化绘制，音效全部由 Web Audio 合成，仓库里没有任何贴图、序列帧或音频文件。整个前端只有一页 HTML、一个 TypeScript 游戏循环和一份 CSS，由 Bun 直接打包并托管。

## 功能

- **单键操作** — 空格 / `W` / `↑` 或按住画面喷气，松开即滑翔；手机、平板直接用指针按住画面。
- **程序化吊装区** — 远近两层城市剪影、距离标柱、铆接钢梁、警示斜纹和纸面颗粒，没有外部美术资源。
- **随机闸架** — 闸架由吊顶或地面伸出，缝隙高度与生成间距随距离收窄；除上下贯通的门架外，还会出现单侧封闭的顶梁与地梁。
- **速度递进** — 起飞后从 300 px/s 加速，随距离增加，上限 590 px/s；HUD 同时显示距离、空速和右侧高度标尺。
- **合成音效** — 引擎低频噪声、风噪、每 100 m 的提示音和撞击声全部由 Web Audio 现场合成；可一键静音，偏好写入 `localStorage`。
- **近失与撞击反馈** — 擦缝而过会溅出火星，撞毁时按 `prefers-reduced-motion` 决定粒子数量与屏幕震动。
- **暂停与重开** — `P` / `Esc` 暂停并冻结高度与距离，`空格` 可在结算后直接重开。
- **本地纪录** — 最远距离保存在 `localStorage` 的 `jetman.best`，重开页面后仍在。
- **可访问性** — 画布带说明性 `aria-label`，状态变化写入 `aria-live` 区域，按钮有可见焦点样式。

## 画面

开始页：试飞记录卡、操作说明与历史最远纪录。

![JETMAN 开始页](screenshots/ready.webp)

试飞中：距离 / 空速 HUD、高度标尺与第一组吊装闸架。

![JETMAN 试飞画面](screenshots/gameplay.webp)

结算页：撞击原因、本次距离、历史纪录与重开入口。

![JETMAN 结算页](screenshots/game-over.webp)

## 操作

| 输入 | 功能 |
| --- | --- |
| `空格` / `W` / `↑`（按住） | 喷气抬升 |
| 松开按键 | 停止喷气，随重力滑翔 |
| 鼠标 / 触屏按住画面 | 喷气抬升 |
| `P` / `Esc` | 暂停 / 继续 |
| `空格`（结算页，撞击 700 ms 后） | 重新试飞 |
| 「暂停」「声开 / 声关」按钮 | 暂停、静音切换 |

开始页可直接点「开始试飞」；暂停页提供「继续试飞」与「重新开始」。窗口失焦时自动松开喷气；标签页隐藏时同样松开，并暂停进行中的试飞。

## 规则与手感

| 项目 | 数值 |
| --- | ---: |
| 重力 | 1200 px/s² |
| 喷气推力 | 2400 px/s² |
| 上升 / 下落速度上限 | -600 / 650 px/s |
| 前进速度 | 300 px/s 起飞，上限 590 px/s |
| 距离换算 | 10 px = 1 m；HUD 空速按 0.36 换算为 km/h |
| 飞行器碰撞半径 | 13 px |
| 闸架宽度 | 46 px |
| 缝隙高度 | 248 px 起，随距离收窄至 162 px；受可视高度限制，最低 120 px |
| 生成间距 | 500 px 起，随距离缩短至 340 px 基准（0.94–1.08 倍随机抖动） |
| 近失判定 | 通过时与缝隙边缘间隙小于 10 px |

第一组闸架是教学门：缝隙固定为 240–276 px，居中生成。之后每 100 m 播放一次提示音并在画面上浮出距离标记。

## 视觉

界面是一张印刷的试飞记录卡，而不是科幻 HUD：

- 纸底 `#e9e0cc`、墨 `#1a1814`、朱红 `#b03a14`，高亮橙 `#d9572b` 只给喷焰、警示条和近失火星。
- 1 px 墨线、2 px 圆角、硬偏移阴影；没有渐变按钮、辉光、毛玻璃或圆角胶囊。
- 标题使用窄体无衬线，读数使用等宽字体，全部来自系统字体栈，不加载 Web Font。
- 画布上覆盖一层 `feTurbulence` 纸面颗粒；`prefers-reduced-motion` 下关闭抖动、减少粒子和屏幕震动。

设计令牌集中在 `src/style.css` 顶部的 `:root`，颜色变量同时被 Canvas 读取。

## 技术栈

| 层 | 选择 |
| --- | --- |
| 运行时 / 打包 | [Bun](https://bun.sh) 1.4（`Bun.serve` + HTML 入口打包） |
| 语言 | TypeScript 5.9（`strict`、`noUncheckedIndexedAccess`） |
| 渲染 | Canvas 2D，单次 `requestAnimationFrame` 循环 |
| 样式 | 原生 CSS，无框架、无预处理器 |
| 音频 | Web Audio API：噪声缓冲、双二阶滤波、振荡器 |
| 状态 | 内存状态机 + `localStorage`（最远纪录、静音偏好） |
| 依赖 | 仅 `typescript` 与 `@types/bun` 两个开发依赖 |

## 快速开始

环境要求：**Bun 1.4+**。

```bash
bun install
bun dev
```

打开 <http://localhost:3000>。`bun dev` 使用 `bun --hot`，改动 `src/` 后页面自动重载。

生产式运行：

```bash
bun run build     # 生成可静态托管的 dist/
bun start         # 或由 Bun.serve 直接托管入口
```

`dist/` 是自包含的静态站点，可直接丢给任意静态服务器；`PORT` 覆盖监听端口，默认 `3000`。

## 常用脚本

```bash
bun run dev       # 热重载开发服务器
bun run start     # 常驻运行
bun run check     # tsc --noEmit
bun run build     # bun build ./index.html --outdir=dist --minify
```

## 项目结构

```text
.
├── index.html          # 舞台、HUD、开始 / 暂停 / 结算三张卡片
├── server.ts           # Bun.serve 入口，托管 index.html
├── src/
│   ├── game.ts         # 游戏循环、物理、闸架生成、Canvas 绘制、Web Audio
│   └── style.css       # 设计令牌、HUD、卡片、响应式与 reduced-motion
├── screenshots/        # README 用的真实运行截图（1440×900 WebP）
├── package.json
└── tsconfig.json
```

## 实现要点

- **固定比例的世界坐标**：相机只沿 X 轴前进，障碍与玩家共享同一套世界坐标；窗口缩放时按比例重映射高度，不重置进行中的试飞。
- **帧率无关**：`dt` 上限 50 ms，避免切换标签页后瞬移穿墙。
- **对象复用**：喷气粒子上限 280，超出后从头部裁剪；障碍离开屏幕 140 px 后从数组移除。
- **按需重绘读数**：只有整数米或整数 km/h 变化时才写 DOM，避免每帧触发文本布局。
- **无素材**：火焰、烟雾、城市剪影、钢梁纹理和警示条都是每帧用路径与矩形画出来的。

## 验证

2026-12-13 在 Bun 1.4.5 / TypeScript 5.9.3 下实测：

```text
$ bun run check
$ tsc --noEmit                    # 无输出，退出码 0

$ bun run build
Bundled 3 modules in 14ms
  index-8ntze65p.js   20.0 KB
  index.html           4.87 KB
  index-pbh18n24.css   9.26 KB
```

截图由 headless Chromium 在 `localhost:3000`、1440×900 视口下实际运行捕获，分别为开始页、试飞中与撞击结算；三张 WebP 均小于 18 KB。仓库没有自动化测试套件，回归检查就是上面的类型检查、构建与一次完整的手动试飞（开始 → 喷气 → 暂停 / 继续 → 撞击 → 重开）。

已知限制：

- 只有本地最远纪录，没有后端、排行榜或账号。
- 音效需要一次用户手势才能启动，这是浏览器的自动播放策略。
- 画面按 2D 横版设计，极窄竖屏下开始卡片会占据下半屏，但仍可正常游玩。

## 许可证

[MIT](./LICENSE) © 2026 GoddoNebianU
