# 微光圣诞 · LUMIÈRE NOËL

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)

> 把今晚，点亮成圣诞。 —— 一个可以亲手点亮、可以听、可以写、可以带走的圣诞夜互动网页。

纯静态：`HTML + CSS + 原生 JS`，运行时零依赖、零构建、零后端，全部交互在浏览器本地完成；仅开发时用 Playwright 跑测试。自带 46 条端到端测试与 GitHub Actions 持续集成。

![桌面端首屏](docs/screenshots/desktop-hero.jpg)

## 四处互动

| 段落 | 玩法 | 用了什么 |
| --- | --- | --- |
| **01 · 点亮夜晚** | 点一下（或摇一摇）水晶球，球内亮灯、飘雪加速、响起风铃 | SVG + CSS 动画、Canvas 雪粒、Web Audio 实时合成 |
| **02 · 愿望树** | 把 5 枚祝愿挂饰逐一点亮；挂满后星星亮起并撒彩纸 | 动态 SVG 节点、进度同步、自定义彩纸粒子 |
| **03 · 寄一张贺卡** | 填写收件人 / 署名 / 祝福语，切换三套底色，盖火漆印，实时预览 | 受控表单、三套主题令牌、火漆印状态机 |
| **04 · 壁炉电台** | 炉火 / 风雪 / 八音盒三层可单独开关，音量可调 | 布朗噪声 + 滤波、随机噼啪声、八音盒合成《平安夜》循环 |

![愿望树挂满](docs/screenshots/desktop-tree.jpg)
![贺卡与火漆印](docs/screenshots/desktop-card.jpg)
![壁炉电台播放中](docs/screenshots/desktop-fireside.jpg)

| 移动端 | 导出的贺卡（1200 × 900） |
| --- | --- |
| ![移动端首屏](docs/screenshots/mobile-hero.jpg) | ![导出的贺卡](docs/screenshots/exported-card.jpg) |

## 体验细节

- **大众习惯的界面**：顶部胶囊导航随滚动高亮当前段落；所有主操作都是同一种金色胶囊按钮；每个互动都有即时动效 + 状态文案反馈，不需要说明书。
- **刷新不丢心意**：挂在树上的愿望、写了一半的贺卡（收件人 / 署名 / 祝福语 / 底色）都会存在本机 `localStorage`，下次打开自动接上；愿望树点「重新挂」会一并清空。数据只留在访客自己的浏览器里，不会上传。
- **写不出来也没关系**：祝福语旁的「换一句」可以在 5 句预设文案间循环，点了立即同步到贺卡预览，也可以在此基础上继续改。
- **分享分场景**：桌面端点击「复制页面链接」一键复制；触屏设备自动换成「分享这束微光」，优先唤起系统分享面板（`navigator.share`），不支持时回退为复制链接。
- **会呼吸的细节**：桌面上指针划过首屏时，水晶球会跟着轻轻偏转并带一点透视纵深；雪粒、炉火、彩纸、月牙全部是 CSS / Canvas / SVG，没有一张位图。
- **响应式**：360 到 1920 共 6 档视口实测无横向溢出；贺卡预览、电台控制台在窄屏改为单列堆叠。
- **无障碍**：语义化标题层级、跳至正文链接、`aria-pressed` / `aria-live` 状态播报；移动端菜单打开时焦点被困在菜单内，`Esc` 可关闭；尊重 `prefers-reduced-motion`，视差与彩纸在减动画模式下自动停用。
- **离线可用**：除了 Google Fonts，没有任何外部请求；贺卡导出用的是 Canvas 本地绘制，图片不上传。
- **不打扰**：音量默认偏低；电台切到后台标签页会自动暂停。

## 本地运行

不需要安装任何东西。任选一种：

```bash
# 方式一：直接双击打开 index.html

# 方式二：起一个本地静态服务（推荐，避免部分浏览器的本地字体限制）
python -m http.server 8080
# 或者用仓库自带的零依赖服务器（Node 18+）：
npm start            # http://127.0.0.1:4173
```

## 目录结构

```
.
├── index.html                 # 全部结构与手绘 SVG 插画
├── styles.css                 # 设计令牌 + 版式 + 动画 + 响应式
├── app.js                     # 四处互动、本地记忆、分享与音频/Canvas 逻辑
├── tests/                     # Playwright 端到端测试（8 个 spec，46 条用例）
│   ├── static-server.js       # 零依赖静态服务器（供测试启动站点）
│   ├── fixtures.js            # 公共夹具：打开页面、收集控制台错误、无溢出断言
│   ├── home.spec.js           # 首屏、区块、导航高亮
│   ├── globe.spec.js          # 01 水晶球点亮 / 键盘 / 指针视差 / reduced-motion
│   ├── wish-tree.spec.js      # 02 愿望树挂载、满树庆祝、重置
│   ├── greeting-card.spec.js  # 03 贺卡实时预览、主题、火漆印、PNG 导出校验
│   ├── fireside-radio.spec.js # 04 电台播放、分层开关、音量
│   ├── memory-share.spec.js   # 本地续存、换一句、桌面复制 / 移动端系统分享
│   ├── responsive.spec.js     # 6 档视口无横向溢出、移动端菜单与触控
│   └── accessibility.spec.js  # 语义、可访问名称、aria 状态
├── scripts/check-syntax.js    # npm run lint：零依赖 JS 语法检查
├── playwright.config.js
├── .github/workflows/ci.yml   # push / PR 时自动检查语法并跑测试
├── .editorconfig / .gitattributes / .gitignore
├── robots.txt
├── docs/screenshots/          # README 展示图
├── LICENSE
└── README.md
```

## 自动化测试

用 [Playwright](https://playwright.dev/) 写的 46 条端到端用例，覆盖四处互动、刷新续存、分享、响应式布局、无障碍基础与边界提示。测试会自动启动本地静态服务器，无需手工开服务。

```bash
# 1. 安装开发依赖
npm install

# 2. 准备浏览器（二选一）
npx playwright install chromium          # 下载 Playwright 自带 Chromium
# 或者复用系统已安装的 Chrome，免下载：
#   macOS / Linux / Git Bash：PW_CHANNEL=chrome npm test
#   PowerShell：$env:PW_CHANNEL="chrome"; npm test

# 3. 运行
npm run lint          # 零依赖语法检查（app.js / tests / scripts）
npm test              # 全部用例，无头模式
npm run test:headed   # 有头模式，亲眼看它操作
npm run test:ui       # Playwright 交互式测试面板
npm run report        # 查看上一次的 HTML 报告
```

**覆盖范围**

| 用例文件 | 关注点 |
| --- | --- |
| `home.spec.js` | 标题唯一、区块与页脚齐全、导航随滚动高亮、无横向溢出 |
| `globe.spec.js` | 点亮 / 复原、按钮联动、键盘 Enter 可点亮、指针视差与移出回正、`prefers-reduced-motion` 降级后仍可用 |
| `wish-tree.spec.js` | 计数与进度同步、取下愿望、逐一点亮 5 枚触发彩纸、一键挂满与重置 |
| `greeting-card.spec.js` | 输入实时同步、三套主题互斥、空祝福拦截盖章并聚焦、盖章后修改自动解封、导出文件为 1200×900 的合法 PNG（校验文件名与文件头） |
| `fireside-radio.spec.js` | 播放 / 暂停、逐层关闭标题联动、全关自动暂停与提示、音量读数与无障碍文本 |
| `memory-share.spec.js` | 愿望树与贺卡草稿刷新后续存、重置清空、恢复时不重放彩纸、不恢复火漆印；「换一句」循环；桌面复制链接、触屏调用 `navigator.share` |
| `responsive.spec.js` | 360 / 390 / 820 / 1280 / 1440 / 1920 六档视口无溢出；移动端菜单开合、焦点归还、Esc 关闭、触控挂愿望 |
| `accessibility.spec.js` | 语言与地标、跳转链接首个可聚焦、所有按钮 / 链接有可访问名称、表单标签关联、`aria-pressed` / `aria-live` |

**持续集成**：仓库自带 GitHub Actions 工作流（`.github/workflows/ci.yml`），每次 push 或 PR 都会在全新环境里安装依赖、先做语法检查、再运行全部用例，并把 HTML 报告作为产物上传。推送后在仓库的 **Actions** 页签就能看到绿色的 CI 徽章。

> 小提示：所有用例都在无头 Chromium 中运行，内置了 `--autoplay-policy=no-user-gesture-required` 参数确保 Web Audio 在无头环境也能启动；字体加载失败产生的控制台噪声已在夹具里过滤，所以离线也能稳定通过。

## 想改哪里

| 想调整 | 位置 |
| --- | --- |
| 配色、圆角、字体 | `styles.css` 顶部 `:root` 令牌 |
| 五枚祝愿挂饰的文案与位置 | `app.js` 里的 `WISHES` |
| 贺卡三套主题的颜色 | `app.js` 里的 `CARD_THEMES` |
| 「换一句」的预设文案 | `app.js` 里的 `BLESSING_PRESETS` |
| 本地存储的键名与结构 | `app.js` 里的 `STORAGE_KEY`（默认 `lumiere-noel:v1`） |
| 八音盒的旋律与节拍 | `app.js` 里的 `MUSIC_BOX_MELODY` / `MUSIC_BOX_BEAT` |
| 导出图片的尺寸与文案 | `app.js` 里的 `buildCardCanvas` |

## 发布到 GitHub Pages（可选）

仓库只需要这三个文件在根目录。推送到 GitHub 后：

**Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save。**

一两分钟后站点就会出现在 `https://<你的用户名>.github.io/<仓库名>/`。

如果之后想绑自己的域名，在 Pages 设置里的 **Custom domain** 填入域名，再到域名服务商添加一条 CNAME 记录即可，HTTPS 会自动签发。

## 浏览器支持

近两年的 Chrome / Edge / Firefox / Safari 均可正常使用。其中壁炉电台依赖 Web Audio；桌面端分享依赖 Clipboard API（仅在 `https://` 或 `localhost` 下生效，本地 `file://` 打开时点击会给出提示）；触屏端优先调用 `navigator.share`，不支持时自动回退为复制链接。愿望树与贺卡草稿依赖 `localStorage`，在无痕模式或禁用存储的环境下会自动降级为「不记忆」，其余互动不受影响。

## 许可

- 代码：MIT，见 [LICENSE](LICENSE)。
- 字体：通过 Google Fonts 加载的 Noto Serif SC、Noto Sans SC、Outfit、Caveat，均为 SIL Open Font License 1.1，可免费商用。
- 音乐：八音盒旋律为公有领域歌曲《平安夜》（Silent Night, 1818），由本项目的合成器实时演奏。
- 插画与图标：全部为手写 SVG / CSS，无第三方图库素材。

---

如果这个页面让你想起了某个想见的人，就把链接发给 TA 吧。
