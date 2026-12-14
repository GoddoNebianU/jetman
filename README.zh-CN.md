# JETMAN · 无尽喷气飞行

[English](README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Canvas 2D](https://img.shields.io/badge/Canvas-2D-E34F26)](https://developer.mozilla.org/docs/Web/API/Canvas_API)
[![Web Audio](https://img.shields.io/badge/Web_Audio-synth-8B5CF6)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)

单键喷气街机游戏：飞行器自动向前，按住喷气抬升，松开滑翔，穿过五种地貌中的缝隙。沿途收集金币与道具，回机库用金币购买永久升级。航线不会结束，每 700 m 更换一片区域，景色、障碍与天气随之改变。

全部画面由 Canvas 2D 绘制，全部音效由 Web Audio 合成，构建产物不包含任何图片或音频文件。

**在线试玩：** <https://goddonebianu.github.io/jetman/>（GitHub Pages，从 `main` 部署）。

## 特性

- **五种地貌，一条无尽航线**：吊装区、草甸、冰川、赤色台地、夜航每 700 m 循环一次，各自拥有天空、视差景物、地面、障碍、天气与 HUD 墨色。
- **地貌过渡**：换区时调色板与视差层在 90 m 内交叉淡出，并有区域卡片提示。
- **成组金币**：直线、弧线、波浪、簇状、环形五种排列，分布在缝隙与空档中；金币价值 1，菱形宝石价值 5。
- **五种道具**：护盾、磁铁、涡轮加速、缓时、金币箱，以漂浮胶囊出现。
- **六项永久升级**：喷口、滑翔翼、回收磁铁、机身装甲、金币鉴定、能量耦合，共 17 级，用库存金币购买。
- **推力重新配平**：净上升加速度 480 px/s²，上升速度上限 -340 px/s，轻点只抬一点，长按缓慢爬升，不会一飞冲天。
- **多样的障碍**：钢制闸门、单侧横梁、摆动缝隙、漂浮危险物（集装箱、蜂巢、冰块、巨石、巡逻无人机）。
- **清晰的进度**：HUD 显示区域编号、区域名称与进度条，每 100 m 有刻度与提示，并保存最远记录。
- **中英双语**：所有标签、结果、播报与 ARIA 描述即时切换，选择会保存。
- **合成音效**：引擎、风声、金币、道具、护盾破碎、换区、撞击与 100 m 提示音，全部实时合成，可静音。
- **暂停、机库与记录**：`P` / `Esc` 暂停，结算与暂停卡可返回机库，金币、升级、最远距离、音效与语言保存在 `localStorage`。
- **响应式与可访问性**：键盘与指针/触摸输入、可见焦点、实时播报、减少动态效果支持，以及完整的画布描述。

## 截图

开始卡片，包含操作说明、最远记录与机库升级列表。

![JETMAN 开始界面与机库](screenshots/ready.webp)

草甸飞行：金币、蜂巢障碍、护盾与区域进度。

![JETMAN 草甸飞行](screenshots/gameplay.webp)

冰川隘口：冰崖、雪花与漂浮冰块。

![JETMAN 冰川飞行](screenshots/biome-glacier.webp)

赤色台地：砂岩柱、漂浮巨石与风沙。

![JETMAN 赤色台地飞行](screenshots/biome-desert.webp)

夜航：弯月、城镇灯火、霓虹塔与余烬。

![JETMAN 夜间飞行](screenshots/biome-night.webp)

吊装区，保留原有钢架气质，现在是无尽航线的一段。

![JETMAN 吊装区飞行](screenshots/biome-gantry.webp)

结算卡片：撞击原因、距离、本局金币、库存与纪录状态。

![JETMAN 结算界面](screenshots/game-over.webp)

390 × 844 竖屏：叠放的 HUD 面板、金币与护盾抵挡。

![JETMAN 竖屏飞行](screenshots/gameplay-mobile.webp)

中文界面，包括机库与区域 HUD。

![JETMAN 中文开始界面](screenshots/ready-zh.webp)

![JETMAN 中文飞行界面](screenshots/gameplay-zh.webp)

![JETMAN 中文结算界面](screenshots/game-over-zh.webp)

## 操作

| 输入 | 动作 |
| --- | --- |
| `空格` / `W` / `↑`（按住） | 喷气抬升 |
| 松开按键 | 停止喷气，随重力滑翔 |
| 鼠标 / 触摸按住画面 | 喷气抬升 |
| `P` / `Esc` | 暂停 / 继续 |
| 结算卡出现 700 ms 后按 `空格` | 再飞一次 |
| `EN` / `中文` | 立即切换整个界面语言 |
| 暂停与声音按钮 | 暂停、静音 / 取消静音 |
| 机库按钮 | 返回开始界面购买升级 |

窗口失焦会释放按住的推力；切到后台会自动暂停。

## 地貌

| 区域 | 景物 | 障碍 | 天气 |
| --- | --- | --- | --- |
| 吊装区 | 吊机、塔架、钢梁、距离标柱 | 铆接钢闸、单侧横梁、悬挂集装箱 | 浮尘 |
| 草甸山脊 | 起伏山丘、树木、飞鸟 | 树皮纹理柱、漂浮蜂巢 | 花粉 |
| 冰川隘口 | 雪顶山峰、冰盖 | 带冰锥的冰崖、漂浮冰块 | 落雪 |
| 赤色台地 | 台地、沙丘、仙人掌 | 砂岩柱、漂浮巨石 | 风沙 |
| 夜航 | 弯月、星空、城镇灯火 | 霓虹塔、巡逻无人机 | 余烬 |

每片区域 700 m，夜航之后重新回到吊装区，区域编号继续递增。障碍会上下摆动，漂浮危险物会浮动，同一地貌也不会完全重复。

## 道具

| 道具 | 效果 | 时长 |
| --- | --- | --- |
| 护盾 | 增加 1 层护盾，最多 3 层。每层抵挡一次撞击，并给予 1.4 s 无敌。 | 直到消耗 |
| 磁铁 | 吸引 108 px 内的金币，每级回收磁铁再扩大 26 px。 | 12 s |
| 涡轮加速 | 前进速度提高 32%，金币价值翻倍。 | 9 s |
| 缓时 | 世界以 62% 速度运行，操作仍然灵敏。 | 6.5 s |
| 金币箱 | 立即获得 16 枚金币，计入本局与库存。 | 立即 |

基础时长按能量耦合等级每级增加 25%，最高 1.75 倍。生效中的道具显示在左下角，护盾层数以光环弧段显示。

## 机库升级

金币在收集时就计入库存，中途放弃也会保留。升级永久生效，从下一局开始应用。

| 升级 | 每级效果 | 级数 | 每级价格 |
| --- | --- | ---: | --- |
| 喷口 | 推力 +10% | 3 | 40、90、170 |
| 滑翔翼 | 重力 -7% | 3 | 50、110、200 |
| 回收磁铁 | 拾取范围 +10 px，磁吸范围 +26 px | 3 | 45、100、180 |
| 机身装甲 | 起飞自带 1 层护盾，满级 2 层 | 2 | 70、160 |
| 金币鉴定 | 金币价值 +20% | 3 | 60、130、240 |
| 能量耦合 | 道具时长 +25% | 3 | 55、120、210 |

全部升满共需 2,030 枚金币。

## 手感与规则

| 项目 | 数值 |
| --- | ---: |
| 重力 | 1200 px/s² |
| 推力 | 1680 px/s²（净上升 480 px/s²） |
| 上升 / 下落速度上限 | -340 / 580 px/s |
| 前进速度 | 起飞 300 px/s，上限 590 px/s；涡轮 ×1.32 |
| 距离换算 | 10 px = 1 m；HUD 空速为速度 × 0.36 km/h |
| 飞行器碰撞半径 | 13 px |
| 区域长度 / 过渡 | 700 m / 90 m 交叉淡化 |
| 障碍宽度 | 46 px（漂浮危险物 50 至 74 px） |
| 缝隙高度 | 起飞 250 px，逐渐收紧到 158 px；最小 128 px |
| 生成间距 | 基础 500 px，最低 330 px，0.94 至 1.08 倍抖动 |
| 护盾层数 | 最多 3 层；破碎后 1.4 s 无敌 |
| 金币排列 | 5 种，每组 4 至 6 枚 |

第一道闸门是宽缝教学模式。每 100 m 响起提示音并浮出距离标记。只有撞击才会结束飞行；最远距离与库存金币会保存。

## 语言

界面默认英文。`src/i18n.ts` 保存全部中英文字符串；`data-i18n`、`data-i18n-html`、`data-i18n-aria-label`、`data-i18n-content` 覆盖静态标记，游戏代码通过 `t()` 获取撞击原因、结算、升级、道具、播报与按钮状态。

切换语言会：

1. 更新整个可见界面、文档标题、meta 描述与 ARIA 标签。
2. 将 `<html lang>` 设为 `en` 或 `zh-CN`。
3. 写入 `jetman.lang`，并刷新暂停、结算与机库卡片上的动态文本。
4. 通过礼貌型实时区域播报新的语言。

## 视觉设计

界面保持印刷试飞卡片的气质，而不是科幻 HUD：

- 纸色 `#e9e0cc`、墨色 `#1a1814`、信号红 `#b03a14`、金色 `#b98a24`；每种地貌提供自己的天空、地面、剪影、柱体、强调色与 HUD 墨色。
- 1 px 墨线、2 px 圆角、硬质偏移阴影；没有模糊光晕、玻璃拟态或胶囊标签。
- HUD 读数放在半透明纸面板上，在包括夜航在内的所有天空下都清晰可读。
- 标题使用窄体系统无衬线，读数使用等宽字体；不加载网络字体。
- 画布上覆盖 `feTurbulence` 颗粒层；`prefers-reduced-motion` 会关闭震动并减少粒子。
- 场景分层：天空渐变与日月、两层视差剪影、天气（分前后两层）、主题天顶与地面、障碍、收集物、飞行器、粒子与浮字。

## 技术栈

| 层 | 选择 |
| --- | --- |
| 包管理与脚本 | [Bun](https://bun.sh) 1.4 |
| 开发服务器与打包 | [Vite](https://vite.dev) 8.4（`base: './'`） |
| 语言 | TypeScript 5.9（`strict`、`noUncheckedIndexedAccess`） |
| 渲染 | Canvas 2D，单一 `requestAnimationFrame` 循环 |
| 样式 | 原生 CSS，无框架或预处理器 |
| 音频 | Web Audio API：噪声缓冲、双二阶滤波器、振荡器 |
| 界面文本 | `src/i18n.ts` 中的小型双语字典 |
| 游戏配置 | `src/config.ts` 中的纯数据与纯函数 |
| 测试 | `bun:test` 覆盖配置层 |
| 状态 | 内存状态机加 `localStorage` |
| 部署 | GitHub Actions → GitHub Pages |
| 依赖 | 仅 `vite` 与 `typescript`（开发依赖） |

## 快速开始

需要 **Bun 1.4+**。

```bash
bun install
bun run dev
```

打开 <http://localhost:3000>。Vite 直接提供 TypeScript 与 CSS 入口并支持热更新。

生产构建与本地预览：

```bash
bun run build
bun run preview
```

`bun run preview` 同样监听 `3000` 端口。构建使用 `base: './'`，因此 `dist/index.html` 引用 `./assets/...`，可以部署在 GitHub Pages 这样的子路径下。

## 脚本

```bash
bun run dev       # Vite 开发服务器，端口 3000
bun run build     # 静态生产构建到 dist/
bun run preview   # 在 3000 端口预览构建结果
bun run start     # preview 的别名
bun run check     # tsc --noEmit
bun run test      # bun:test 配置与升级测试
```

## 部署到 GitHub Pages

`.github/workflows/pages.yml` 在每次推送到 `main` 或手动触发时运行：

1. 使用 `bun install --frozen-lockfile` 安装依赖。
2. 运行 `bun run check`、`bun run test`、`bun run build`。
3. 用 `actions/upload-pages-artifact` 上传 `dist/`。
4. 用 `actions/deploy-pages` 部署。

工作流拥有 `pages: write` 与 `id-token: write` 权限，使用 `github-pages` 环境，仓库的 Pages 来源是 GitHub Actions 工作流。发布地址为 <https://goddonebianu.github.io/jetman/>。

## 项目结构

```text
.
├── index.html              # 舞台、HUD、开始 / 结算 / 暂停卡片与机库标记
├── vite.config.ts          # base: './'，开发与预览端口 3000
├── src/
│   ├── game.ts             # 循环、物理、生成、Canvas 渲染、输入与音频
│   ├── config.ts           # 手感参数、地貌、升级、道具、金币排列与区域计算
│   ├── i18n.ts             # 中英文字典、DOM 应用与持久化
│   └── style.css           # 设计变量、卡片、HUD 面板、机库与响应式规则
├── tests/
│   └── config.test.ts      # 升级、道具、区域与关卡生成测试
├── screenshots/            # 1440×900、1280×720、390×844 的真实浏览器截图
├── .github/workflows/
│   └── pages.yml           # GitHub Pages 检查、测试、构建与部署
├── package.json
└── tsconfig.json
```

## 实现说明

- **纯配置层**：`src/config.ts` 保存手感常量、五种地貌、六项升级、五种道具、区域计算、缝隙尺寸、障碍方案与金币排列生成器。它不依赖 DOM，测试可直接在 Bun 中运行。
- **世界坐标**：摄像机沿 X 前进，障碍、金币、道具与飞行器共享世界坐标。窗口尺寸变化时按比例重映射高度，不会重置本局。
- **地貌混合**：`regionAt(meters)` 返回当前地貌、上一地貌与进入新区域前 90 m 的 0 到 1 混合值；渲染器据此混合天空渐变、地面颜色与两层视差。
- **摆动与碰撞**：摆动障碍每帧更新实时缝隙或漂浮高度，碰撞、金币摆放与缝隙余量都读取实时值。金币与缝隙边缘的间距大于最大摆幅，避免金币落进移动的柱体。
- **帧率无关**：`dt` 上限 50 ms，后台标签页恢复时不会穿过横梁。
- **对象复用**：喷气粒子上限 280 并从头部裁剪；障碍、金币与道具在镜头后方移除。
- **减少 DOM 写入**：距离、空速、金币、库存、道具条与区域进度只在显示值变化时更新。
- **无游戏素材**：火焰、烟雾、山丘、山峰、台地、城镇灯火、冰面、梁体纹理、警示条、金币、道具与粒子全部由路径和矩形逐帧绘制。
- **本地化逻辑**：撞击原因、升级名称与道具名称使用消息键，打开的卡片在切换语言时能正确重绘。
- **存储键**：`jetman.best`、`jetman.coins`、`jetman.upgrades`、`jetman.lang`、`jetman.sound`。

## 验证

2026-12-14 使用 Bun 1.4.5、Vite 8.4.2、TypeScript 5.9.3 测得：

```text
$ bun run check
$ tsc --noEmit                    # 通过，退出码 0

$ bun run test
19 pass, 0 fail, 821 expect() calls

$ bun run build
✓ 7 modules transformed.
dist/index.html                  7.99 kB │ gzip:  2.30 kB
dist/assets/index-DKuCbRUE.css  14.42 kB │ gzip:  3.85 kB
dist/assets/index-DHndIKpU.js   59.18 kB │ gzip: 20.74 kB
✓ built in 86ms
```

无头 Chromium 浏览器检查：

- 1280 × 720 与 390 × 844 均无横向溢出，无控制台或页面错误。
- 在 240、980、1640、2480、3200 m 处分别渲染五种地貌，天空、景物、天气与障碍样式各不相同。
- 开始、按住喷气、`P` 暂停、继续、撞毁、返回机库均可正常操作。
- 购买升级会扣除金币（`210 → 120`）、提升已存等级，并在刷新后保留。
- 语言切换会更新整个页面与游戏内区域 HUD，并写入 `localStorage`。
- 一层护盾抵挡一次天顶撞击（`护盾 ×2 → 护盾 ×1`），并获得 1.4 s 无敌继续飞行。
- 拾取缓时胶囊会显示 7 s 计时并改变世界速度；涡轮与磁铁计时也会显示在 HUD。
- 截图均来自构建后的真实站点：卡片 1440 × 900，游戏 1280 × 720，竖屏 390 × 844。

已知限制：

- 记录、金币与升级仅保存在本地，没有后端、账号或排行榜。
- 受浏览器自动播放策略限制，音频需要一次用户操作后才能启动。
- 在较矮的视口中开始卡片需要内部滚动；1440 × 900 及以上可以完整显示机库。
- GitHub Pages 只提供静态文件，没有服务端运行时。

## 许可证

[MIT](./LICENSE) © 2026 GoddoNebianU
