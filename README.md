# 微光圣诞 · LUMIÈRE NOËL

一个圣诞主题的单页互动站点：点亮水晶球、挂满愿望树、生成并导出贺卡、用 Web Audio 实时合成壁炉环境音。

纯静态，运行时零依赖、零构建、零后端；三个文件（`index.html` / `styles.css` / `app.js`）放在任意静态服务器上即可运行。仓库附带 46 条 Playwright 端到端测试和 GitHub Actions 工作流。

## 预览

> 六张图统一输出为 1200 × 900 画幅，在 GitHub、本地 Markdown 预览与窄屏下都保持等大、等比例显示。

| 桌面端 · 首屏 | 桌面端 · 愿望树 |
| --- | --- |
| ![桌面端首屏](docs/screenshots/desktop-hero.jpg) | ![愿望树挂满](docs/screenshots/desktop-tree.jpg) |
| **桌面端 · 贺卡与火漆印** | **桌面端 · 壁炉电台** |
| ![贺卡与火漆印](docs/screenshots/desktop-card.jpg) | ![壁炉电台播放中](docs/screenshots/desktop-fireside.jpg) |
| **移动端 · 首屏（390 × 844 渲染）** | **导出的贺卡 PNG（1200 × 900）** |
| ![移动端首屏](docs/screenshots/mobile-hero.jpg) | ![导出的贺卡](docs/screenshots/exported-card.jpg) |

## 功能与实现

| 模块          | 交互                                    | 实现要点                                                                                                                                                                                                             |
| ----------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **01 水晶球**  | 点击水晶球或「摇一摇水晶球」按钮，切换点亮 / 复原状态          | 手写 SVG 树与装饰由 `buildGlobeDecor` 按固定种子（`seededRandom(20261225)`）生成；状态类 `.is-lit` / `.is-shaking`；指针移动写入 `--tilt-x` / `--tilt-y`，CSS 以 `perspective(1100px) rotateX(-3.2deg) rotateY(4.2deg)` 做轻微视差；Web Audio 合成风铃声 |
| **02 愿望树**  | 5 个愿望 chip 逐枚挂上 / 取下、「全部挂上」「重新挂」      | 挂饰坐标与颜色定义在 `WISHES`；`Set` 维护已挂状态，同步 `aria-pressed` 与进度条 `aria-valuenow`；挂满 5 枚触发 `.is-complete` 并生成 28 片 CSS 彩纸（3.4s 后自动移除）                                                                                      |
| **03 贺卡**   | 输入收件人 / 署名 / 祝福语，切换 3 套底色，盖火漆印，导出 PNG | 输入事件直写预览节点（`updateCardLive`）；三套主题色板在 `CARD_THEMES`；火漆印为 `.is-sealed` 状态，修改任一字段自动解封；导出由离屏 Canvas 按 1200 × 900 重绘全部元素后 `toBlob('image/png')`，文件名 `微光圣诞贺卡-{主题名}-给{收件人}.png`                                         |
| **04 壁炉电台** | 播放 / 暂停，炉火、风雪、八音盒三层独立开关，音量滑块          | 单个 `AudioContext` 懒初始化；复用一段 3 秒布朗噪声缓冲：炉火 = `lowpass` + 随机噼啪包络，风雪 = `bandpass` + LFO 调制，八音盒 = 正弦基频 + 三角泛音按 `MUSIC_BOX_MELODY` 调度（节拍 `0.34s`）；三层全关自动暂停，`visibilitychange` 切后台自动暂停                                  |
| **本地记忆**    | 刷新后恢复愿望与贺卡草稿                          | 键名 `lumiere-noel:v1`，读写包在 `try/catch` 中，隐私模式或配额不足时静默降级                                                                                                                                                           |
| **分享**      | 桌面一键复制链接；触屏调起系统分享                     | 桌面用 Clipboard API；`matchMedia('(pointer: coarse)')` 命中时改为 `navigator.share`，不支持或取消时回退复制                                                                                                                          |

## 技术栈与约束

- **HTML / CSS**：原生语义标签；CSS 自定义属性、Grid / Flexbox、`clamp()` 流式字号；无预处理器。
- **JavaScript**：单文件 IIFE（`'use strict'`），ES2017+ 语法，无框架、无模块打包器、无 polyfill。
- **浏览器 API**：Canvas 2D（首屏雪粒、贺卡导出）、Web Audio API（风铃与环境音）、IntersectionObserver（导航高亮、入场动画、雪粒离屏暂停）、`localStorage`、`navigator.share`。除 IntersectionObserver 有特性检测外，其余能力不可用时均有降级路径。
- **外部请求**：仅 Google Fonts（Noto Serif SC、Noto Sans SC、Outfit、Caveat），字体加载失败时回退到系统字体，不影响布局与功能。无接口请求、无统计埋点、无 Cookie。
- **开发依赖**：Node.js ≥ 18，`@playwright/test ^1.66.1`；仅用于测试与本地静态服务，不影响部署产物。

## 目录结构

```
.
├── index.html                 # 页面结构与全部手写 SVG 插画
├── styles.css                 # 设计令牌、版式、动画、响应式（约 2800 行）
├── app.js                     # 交互逻辑，按注释分节（约 1600 行）
├── tests/                     # Playwright 端到端测试（8 个 spec，46 条用例）
│   ├── static-server.js       # 零依赖静态服务器（默认 4173 端口，可用 PORT 覆盖）
│   ├── fixtures.js            # 夹具：打开页面、收集控制台错误、无溢出断言
│   ├── home.spec.js           # 首屏、区块、导航高亮
│   ├── globe.spec.js          # 水晶球点亮、键盘操作、视差、reduced-motion
│   ├── wish-tree.spec.js      # 愿望树挂载、满树庆祝、重置
│   ├── greeting-card.spec.js  # 贺卡预览、主题、火漆印、PNG 导出校验
│   ├── fireside-radio.spec.js # 电台播放、分层开关、音量
│   ├── memory-share.spec.js   # 本地续存、换一句、桌面复制与触屏系统分享
│   ├── responsive.spec.js     # 多视口无横向溢出、移动端菜单与触控
│   └── accessibility.spec.js  # 语义、可访问名称、aria 状态
├── scripts/check-syntax.js    # npm run lint：零依赖 JS 语法检查
├── docs/screenshots/          # README 展示图（JPEG）
├── playwright.config.js       # 自动启动本地服务器、CI 重试与报告配置
├── .github/workflows/ci.yml   # push / PR：语法检查 + 全量测试 + 上传报告
├── .editorconfig / .gitattributes / .gitignore
├── robots.txt                 # 允许收录
├── package.json / package-lock.json
├── LICENSE                    # MIT
└── README.md
```

`app.js` 的分节顺序与页面自上而下的区块一致：本地记忆 → Toast → 音频基础与提示音 → 页头 / 滚动进度 / 导航 → 移动端菜单 → 入场动画 → 首屏雪粒 → 水晶球 → 愿望树 → 贺卡 → 电台 → 分享，末尾同步输入框初值。

## 本地运行

不需要任何构建步骤。任选一种方式：

```bash
# 方式一：任意静态服务器
python -m http.server 8080

# 方式二：仓库自带的零依赖服务器（Node ≥ 18）
npm start                      # http://127.0.0.1:4173
```

也可以直接双击 `index.html`。但 `file://` 协议下 Clipboard API 不可用（点击分享会给出提示），且部分浏览器对本地字体的处理不同，日常开发建议使用本地服务器。

## 实现说明

### 状态与持久化

`localStorage` 中只存一个 JSON 对象，键为 `lumiere-noel:v1`：

```json
{
  "wishes": ["peace", "reunion"],
  "card": { "to": "小满同学", "from": "阿柚", "message": "...", "theme": "berry" }
}
```

- 恢复愿望时调用 `addWish(id, { silent: true })`，不会重放提示音、彩纸或满树庆祝，只弹出一次轻提示；「重新挂」会同步清空存储。
- 恢复贺卡只回填草稿字段与底色，不恢复火漆印状态——未点「盖上火漆印」的始终是草稿。
- 字数上限：收件人与署名各 12 字符（`slice(0, 12)` + `maxlength`），祝福语 64 字符；计数按去除换行后的码点（`Array.from`）统计，显示在 `#msgCount`。

### 视觉与动画

- 设计令牌集中在 `styles.css` 顶部的 `:root`：松绿夜色 `--pine-1000` ~ `--pine-500`（主背景 `#0A2A22`）、奶油纸色 `--cream-50` ~ `--cream-400`（`#FFFBF3`）、酒红 `--berry-700` ~ `--berry-400`（`#781F27` / `#B9342E`）、香槟金 `--gold-500` ~ `--gold-200`（`#E6B65C` / `#F3D08B` / `#FAE7BE`），以及四套字体栈与缓动曲线。
- 区块之间用负外边距 + 大圆角叠压（`margin-top: -44px; border-radius: 44px 44px 0 0`），在深绿、奶油、酒红、深绿之间交替。
- 首屏雪粒为 Canvas 2D：`devicePixelRatio` 上限取 2，`requestAnimationFrame` 循环；`IntersectionObserver` 在首屏离开视口时停循环，`visibilitychange` 切后台时停循环并只在恢复可见时重启；窗口 `resize` 防抖 160ms。
- 导航高亮与入场动画同样使用 `IntersectionObserver`；不支持时入场元素直接可见。
- 响应式断点为 1120 / 980 / 760 / 560 / 400px；测试覆盖 360、390、820、1280、1440、1920 六档视口。
- `prefers-reduced-motion: reduce` 下：CSS 将动画与过渡时长压到 0.001ms 并隐藏飘雪层；JS 停用视差、火花、彩纸与雪粒循环，但保留水晶球点亮、愿望挂载、电台播放等状态型交互。

### 无障碍

- 页面只有一个 `h1`，区块各自带 `aria-labelledby`；顶部有「跳到主要内容」链接且是首个可聚焦元素。
- 所有切换型控件（水晶球、愿望 chip、主题按钮、电台层开关、播放按钮、火漆印按钮）维护 `aria-pressed`；进度条为 `role="progressbar"` 并同步 `aria-valuenow`；状态变化通过 Toast（`role="status"`）与 `#wishStatus` 播报。
- 移动端菜单打开时给菜单移除 `inert`、把焦点移入首个链接并限制 Tab 循环；`Esc` 或点击关闭按钮收起，焦点归还给触发按钮。
- 表单控件均有关联 `<label>`，校验失败时设置 `aria-invalid` 并把焦点移回输入框。

### 音频

- 首次用户手势后才创建 `AudioContext`；不支持或创建失败时给出提示，页面其余部分不受影响。
- 三种提示音由 `playChime(kind)` 合成：`shake`（B4 + E5 正弦，0.6s）、`complete`（C5–E5–G5–C6–E6 五音上行，1.35s）、`stamp`（D3 + A3 三角波，0.36s），每次仅创建临时振荡器与增益节点，播放完自动断开。
- 环境音节点在首次播放时构建一次并常驻：`master gain → destination`；炉火与风雪共用同一 3 秒噪声缓冲，三个分轨各有独立增益，`applyAmbienceMix` 按开关状态做平滑过渡；音量滑块直接写 `master.gain`。
- 八音盒使用前瞻调度（`scheduleMusic`），旋律为公有领域《平安夜》。

### 贺卡导出

`buildCardCanvas(canvas, options)` 在离屏 Canvas 上以 1200 × 900 重绘：背景渐变、月亮与星点、边框、主题色文字、火漆印图案；绘制前调用 `ensureCanvasFonts()` 等待字体就绪，避免导出图回退字体。导出优先 `canvas.toBlob`，失败时退回 `toDataURL`。全程在本地完成，图片不上传。

## 自动化测试

```bash
npm install
npx playwright install chromium     # 或复用系统 Chrome，免下载：

# macOS / Linux / Git Bash
PW_CHANNEL=chrome npm test
# PowerShell
$env:PW_CHANNEL="chrome"; npm test

npm run lint          # 零依赖语法检查（app.js / tests / scripts）
npm test              # 46 条用例，无头模式
npm run test:headed   # 有头模式
npm run test:ui       # Playwright 测试面板
npm run report        # 查看上次的 HTML 报告
```

**测试基础设施**：`playwright.config.js` 的 `webServer` 会自动启动 `tests/static-server.js`（本地已运行时复用）；默认视口 1440 × 900，`locale: 'zh-CN'`，`acceptDownloads: true`；启动参数带 `--autoplay-policy=no-user-gesture-required`，保证无头环境中 Web Audio 可以启动；`trace` 仅在首次重试时录制——部分 Windows 环境下本地开启 trace 会拖慢浏览器上下文关闭。

**夹具行为**（`tests/fixtures.js`）：每个用例打开 `/`，等待 `document.fonts.ready`（最多 4 秒），并收集 `pageerror` 与非字体类的 `console.error`；字体加载失败（离线或网络受限）产生的噪声被过滤，保证测试不依赖外网。

| 用例文件                     | 条数 | 关注点                                                                           |
| ------------------------ | -- | ----------------------------------------------------------------------------- |
| `home.spec.js`           | 5  | 标题唯一、区块与页脚齐全、导航随滚动高亮、无横向溢出                                                    |
| `globe.spec.js`          | 5  | 点亮 / 复原、按钮联动、键盘 Enter 点亮、指针视差与移出回正、reduced-motion 下仍可点亮                       |
| `wish-tree.spec.js`      | 5  | 计数与进度同步、取下愿望、逐一点亮 5 枚触发彩纸、一键挂满与重置                                             |
| `greeting-card.spec.js`  | 6  | 输入实时同步、三套主题互斥、空祝福拦截并聚焦、盖章后修改自动解封、导出文件为 1200 × 900 的合法 PNG（校验文件名、文件头与 IHDR 宽高） |
| `fireside-radio.spec.js` | 5  | 播放 / 暂停、逐层关闭时标题联动、全关自动暂停并提示、音量读数与 `aria-valuetext`                            |
| `memory-share.spec.js`   | 5  | 刷新后续存与重置清空、恢复时不重放彩纸且不恢复火漆印、「换一句」预设循环、桌面复制链接、触屏 `navigator.share`              |
| `responsive.spec.js`     | 9  | 六档视口与滚动到底部后无横向溢出；移动端菜单开合、焦点归还、Esc 关闭、触控挂载愿望                                   |
| `accessibility.spec.js`  | 6  | 语言与地标、跳转链接首个可聚焦、按钮均有可访问名称、表单标签关联、`aria-pressed` / `aria-live`                 |

**持续集成**：`.github/workflows/ci.yml` 在 push 到 `main`、PR 和手动触发时运行：`npm ci` → `npm run lint` → 安装 Chromium → `npm test`，并把 `playwright-report/` 作为产物上传（保留 7 天）。CI 下重试 2 次、并发 2 个 worker。

推送后如果希望在 README 顶部显示 CI 状态徽章，把下面这行加到标题下方（替换用户名与仓库名）：

```markdown
[![CI](https://github.com/<你的用户名>/<仓库名>/actions/workflows/ci.yml/badge.svg)](https://github.com/<你的用户名>/<仓库名>/actions)
```

> 默认不内置徽章：仓库内的相对路径徽章只在 GitHub 网页上有效，本地 Markdown 预览会显示为图片加载失败；写死绝对地址则在推送前同样无法显示。

## 可调参数

| 想调整             | 位置                                             |
| --------------- | ---------------------------------------------- |
| 配色、字体栈、圆角、阴影    | `styles.css` 顶部 `:root` 的 CSS 变量               |
| 五枚愿望挂饰的文案、坐标、颜色 | `app.js` 的 `WISHES`                            |
| 三套贺卡底色          | `app.js` 的 `CARD_THEMES`                       |
| 「换一句」的预设祝福      | `app.js` 的 `BLESSING_PRESETS`                  |
| 本地存储键名          | `app.js` 的 `STORAGE_KEY`                       |
| 八音盒旋律与节拍        | `app.js` 的 `MUSIC_BOX_MELODY`、`MUSIC_BOX_BEAT` |
| 导出图片尺寸与绘制内容     | `app.js` 的 `buildCardCanvas`                   |
| 测试静态服务端口        | 环境变量 `PORT`（默认 4173）                           |

## 部署（维护者参考）

本节面向需要自行托管或 fork 后重新发布的维护者，普通访客无需阅读，直接访问线上页面即可。

站点没有构建步骤，也不需要服务端。在 GitHub 上：Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save。约 1–2 分钟后可访问 `https://<用户名>.github.io/<仓库名>/`。仓库自带的 CI 只负责测试与报告，不参与部署，Pages 直接托管分支上的静态文件。

其他静态托管：把 `index.html`、`styles.css`、`app.js` 放到任意对象存储或 CDN 根目录即可；自定义域名在 Pages 设置里填 Custom domain，并在 DNS 添加 CNAME 记录，HTTPS 证书会自动签发。

## 浏览器兼容与降级

支持近两年的 Chrome / Edge / Firefox / Safari。

- **Web Audio**：需要用户手势触发；不可用时电台显示提示，其余交互照常。
- **Clipboard API**：仅在 `https://` 或 `localhost` 下可用；本地 `file://` 打开时点击分享会提示手动复制。
- **`navigator.share`**：仅部分移动端浏览器支持；不支持时回退为复制链接。
- **`localStorage`**：隐私模式或禁用存储时 `storage.read` / `write` 的异常被捕获，降级为「不记忆」，不留报错。
- **`prefers-reduced-motion`**：CSS 与 JS 两侧均按上文降级。

## 已知限制与取舍

- 字体通过 Google Fonts 在线加载，离线时回退系统字体；中文字体按 unicode-range 切片，首次加载字体请求较多。没有自托管字体，是为了避免引入上百个字体分片文件、保持仓库轻量。
- 选择单文件 IIFE 而非 ES Modules：`file://` 直接打开即可运行，不需要本地服务器，也便于复制到任意静态托管。代价是 `app.js` 较长，继续扩展时建议按小节拆分。
- 环境音只有总音量可调，炉火 / 风雪 / 八音盒三层没有单独音量滑块。
- 贺卡导出固定为 1200 × 900 PNG，不提供尺寸选项。

## 许可与素材

- 代码：MIT，见 [LICENSE](LICENSE)。
- 字体：Noto Serif SC、Noto Sans SC、Outfit、Caveat，均为 SIL Open Font License 1.1，可免费商用。
- 音乐：八音盒旋律为公有领域歌曲《平安夜》（Silent Night, 1818），由页面合成器实时演奏。
- 插画与图标：全部为手写 SVG / CSS / Canvas 绘制，未使用第三方图库素材。
