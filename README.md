# 微光圣诞 · LUMIÈRE NOËL

> 把今晚，点亮成圣诞。 —— 一个可以亲手点亮、可以听、可以写、可以带走的圣诞夜互动网页。

纯静态：`HTML + CSS + 原生 JS`，零依赖、零构建、零后端，全部交互在浏览器本地完成。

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
- **响应式**：1440 桌面 / 820 平板 / 390 手机三档均无横向溢出；贺卡预览、电台控制台在窄屏改为单列堆叠。
- **无障碍**：语义化标题层级、跳至正文链接、`aria-pressed` / `aria-live` 状态播报；移动端菜单打开时焦点被困在菜单内，`Esc` 可关闭；尊重 `prefers-reduced-motion`。
- **离线可用**：除了 Google Fonts，没有任何外部请求；贺卡导出用的是 Canvas 本地绘制，图片不上传。
- **不打扰**：音量默认偏低；电台切到后台标签页会自动暂停。

## 本地运行

不需要安装任何东西。任选一种：

```bash
# 方式一：直接双击打开 index.html

# 方式二：起一个本地静态服务（推荐，避免部分浏览器的本地字体限制）
python -m http.server 8080
# 然后访问 http://localhost:8080
```

## 目录结构

```
.
├── index.html          # 全部结构与手绘 SVG 插画
├── styles.css          # 设计令牌 + 版式 + 动画 + 响应式
├── app.js              # 四处互动与音频/Canvas 逻辑
├── docs/screenshots/   # README 展示图
├── LICENSE             # MIT
└── README.md
```

## 想改哪里

| 想调整 | 位置 |
| --- | --- |
| 配色、圆角、字体 | `styles.css` 顶部 `:root` 令牌 |
| 五枚祝愿挂饰的文案与位置 | `app.js` 里的 `WISHES` |
| 贺卡三套主题的颜色 | `app.js` 里的 `CARD_THEMES` |
| 八音盒的旋律与节拍 | `app.js` 里的 `MUSIC_BOX_MELODY` / `MUSIC_BOX_BEAT` |
| 导出图片的尺寸与文案 | `app.js` 里的 `buildCardCanvas` |

## 发布到 GitHub Pages（可选）

仓库只需要这三个文件在根目录。推送到 GitHub 后：

**Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save。**

一两分钟后站点就会出现在 `https://<你的用户名>.github.io/<仓库名>/`。

如果之后想绑自己的域名，在 Pages 设置里的 **Custom domain** 填入域名，再到域名服务商添加一条 CNAME 记录即可，HTTPS 会自动签发。

## 浏览器支持

近两年的 Chrome / Edge / Firefox / Safari 均可正常使用。其中壁炉电台依赖 Web Audio，分享按钮依赖 Clipboard API（仅在 `https://` 或 `localhost` 下生效；本地 `file://` 打开时点击会给出提示）。

## 许可

- 代码：MIT，见 [LICENSE](LICENSE)。
- 字体：通过 Google Fonts 加载的 Noto Serif SC、Noto Sans SC、Outfit、Caveat，均为 SIL Open Font License 1.1，可免费商用。
- 音乐：八音盒旋律为公有领域歌曲《平安夜》（Silent Night, 1818），由本项目的合成器实时演奏。
- 插画与图标：全部为手写 SVG / CSS，无第三方图库素材。

---

如果这个页面让你想起了某个想见的人，就把链接发给 TA 吧。
