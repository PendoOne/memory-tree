# Memory Tree · 3D 互动生日贺卡

深夜森林里，一棵被暖金色灯光点亮的 3D 圣诞树。点灯 → 刮开玻璃球里的回忆 → 拆开树下礼物读信 → 写下愿望挂上树顶星星 → 收下专属生日祝福。

暗调梦幻童话风格，配色取自深森林绿 `#10291F`、墨绿 `#07130F`、暖金 `#D6AE61`、暗酒红 `#8A493D`、暖奶油白 `#E8DCC0`。

## 快速开始

```bash
npm install
npm run dev                  # 开发：http://localhost:3000
npm run build && npm start   # 生产预览
npm run export               # 静态导出到 out/（GitHub Pages 用）
```

需要 Node 18+（开发时使用 Node 22）。项目为纯前端静态页面 + 本地资源，无数据库、无后台、无支付。

## 定制你的贺卡（可视化编辑器，无需改代码）

站点自带一个浏览器编辑器：**`https://pendoone.github.io/memory-tree/create.html`**（初始页右下角「✎ 制作同款贺卡」也能进入）。

1. 打开编辑器，填写收卡人 / 送礼人、默认语言、定时解锁时间、结尾祝福，编辑生日信件。
2. 在「回忆玻璃球」里上传照片（自动裁成 4:5 并压缩到约 100KB 内，最多 8 个），填写标题和文字；可添加 / 移除回忆。
3. 点 **预览贺卡** 在新标签页即时查看效果（读取本机草稿 `localStorage`，不影响线上）。
4. 满意后点 **导出 content.json** —— 得到的 `content.json` 已内嵌所有照片（data URL），无需单独传图。
5. 打开 GitHub 仓库 `PendoOne/memory-tree` → `public` 文件夹 → **Add file → Upload files** → 上传并覆盖 `content.json` → Commit，等约 1 分钟 Actions 自动部署，线上所有人即看到新内容。

### 内容加载优先级

1. `?draft=1` 预览地址：读取浏览器本机草稿（编辑器「预览贺卡」自动使用）。
2. `public/content.json`：线上正式内容（编辑器导出的文件，内嵌照片或引用路径均可）。
3. `content/config.ts` 里的 `CONFIG`：构建时内置的默认内容（Emma / Alex 示例），也是类型定义与文案样板。

> 直接改 `content/config.ts` 也能生效（没有 `public/content.json` 时用它兜底）；如果同时存在 `content.json`，线上优先读取 `content.json`。

### `CONFIG` / `content.json` 字段

```ts
{
  name: "Emma",              // 收卡人姓名
  from: "Alex",              // 送礼人姓名
  memories: [                // 回忆：任意长度，最多 8 条
    {
      img: "photos/memory-01.jpg",  // public/ 下的路径、完整 https 链接或 data URL
      title: "The night we found the lights",
      text: "一段属于这张照片的话……",
      accent: "#D6AE61",             // 可选：玻璃球内的点缀色
    },
  ],
  letter: {                  // 生日信件
    eyebrow: "A letter kept beneath the tree",
    title: "To my dearest Emma,",
    salutation: "Happy birthday, my love.",
    paragraphs: ["第一段", "第二段"],
    signoff: "With all my love,",
    signature: "Alex",
  },
  unlockTime: "",            // 定时解锁，例如 "2026-12-31T23:59:59+08:00"；留空 "" 不锁定
  lang: "zh",                // 默认界面语言："zh" 中文 / "en" English
  finalMessage: "结尾页的专属祝福……",
}
```

- **照片**：编辑器会自动压缩；手动放置时把图片放进 `public/photos/`，`img` 写 `photos/xxx.jpg`（相对路径，GitHub Pages 子路径下也能正常加载）。建议 4:5 竖图、宽约 1100px。
- **玻璃球数量**：`memories` 最多 8 条（超出截断）。玻璃球沿树的单螺旋自动排布，编号 `01 / 02 / 03…` 自动生成；每个球内的圆形照片就是该条的 `img`。
- **中英文切换**：界面文案（标题、按钮、提示、信件框架、锁定页）内置中英双语，右上角 `中 / EN` 切换，默认跟随 `lang`；客户写进配置的名字、祝福、回忆标题和正文保持原文不翻译。

## 互动流程

| 阶段 | 交互 |
| --- | --- |
| 进入 | 暗场，显示 "A little magic is waiting for you..." / "Click to begin"；点击后串灯、玻璃球、礼物依次点亮，并开始播放背景音乐（不自动播放） |
| 探索回忆 | 树上 4–8 个可点击玻璃球。点开后照片先被金色刮刮乐涂层盖住，用鼠标或手指刮开，刮开面积达到 60% 自动完全显现；照片下方是回忆标题 + 一段话 |
| 进度提示 | 底部 `回忆 x/N · 信 · 星星` 随进度依次点亮。没看完所有回忆时礼物按钮置灰，点击会弹出提示；没读完信时许愿/星星不可用 |
| 开礼物读信 | 看完所有回忆后礼盒解锁，点击触发开盒动画并展示完整生日信件，手机端信纸可滑动阅读 |
| 许愿 | 读完信关闭后弹出许愿框：输入框「写下你的愿望」+ 按钮「把愿望挂上星星」。愿望为空时按钮不可点；提交后愿望飘向树顶，星星逐渐亮起、整树变亮、金色粒子绽放 |
| 结局 | 结尾页展示「生日快乐，[Name]！」、专属祝福、「爱你的，[From]」，保留分享（生成 4:5 贺卡 PNG 保存到设备 / 手机调起系统分享）与重播按钮 |

### 定时锁定

`CONFIG.unlockTime` 设为未来时间时，打开链接只显示锁定页：树影剪影 + 倒计时 +「有人为你准备了一棵树」，到点自动解锁进入首页（无需刷新）。留空 `""` 或时间已过则不锁定。

### 音乐与语言

- 背景音乐由 Web Audio 在点击「点击开始」后合成播放，右上角可静音/开启，不自动播放。
- 右上角 `中 / EN` 可随时切换界面语言（含初始页），不依赖 hover，手机端为触屏交互。

## 技术栈

Next.js 15（App Router）· TypeScript · React Three Fiber · Three.js · @react-three/drei · @react-three/postprocessing · GSAP · Framer Motion · Tailwind CSS。

3D 场景全部程序化建模，不加载外部模型：InstancedMesh 枝叶、玻璃球 `MeshTransmissionMaterial`、金色五角星、礼盒、串灯、金色粒子，配合 Bloom、景深、ACES 色调映射与阴影。检测到软件渲染或移动端时自动降级（关闭 DOF、降低分辨率与采样数）。背景音乐与环境音由 Web Audio 实时合成，无需音频文件。

## 目录结构

```
app/                    layout、page、全局样式、favicon
content/config.ts       内置默认内容与字段类型（兜底内容）
public/content.json     线上正式内容（由编辑器导出 / 上传）
public/create.html      浏览器可视化编辑器（/create.html）
lib/                    content / runtimeConfig / i18n / tree 几何 / 程序化纹理 / 环境音 / shareCard
components/
  ExperienceRoot.tsx      读取 content.json / 草稿后再挂载体验
  BirthdayExperience.tsx  状态机、流程锁定、许愿飞行、弹窗编排
  MemoryTree.tsx          Canvas、相机、灯光、树体、串灯、背景
  TreeOrnaments.tsx       可点击玻璃球（螺旋布局 + 球内照片 + 编号标签）
  GiftBox.tsx             礼盒与开盒动画（锁定态）
  GoldenStar.tsx          树顶星（锁定态）
  ParticleEffects.tsx     金色粒子
  PhotoViewer.tsx         刮刮乐照片弹窗
  LetterModal.tsx / WishModal.tsx / LockScreen.tsx / BirthdayEnding.tsx
  IntroOverlay.tsx / Hud.tsx / icons.tsx
public/photos/          本地照片
scripts/                Playwright 桌面 / 移动端全流程验证脚本、静态导出修正脚本
```

## 部署到 GitHub Pages

仓库已内置 `.github/workflows/deploy.yml`：推送到 `main` 后自动 `npm ci` → `npm run export` → 发布 `out/` 到 GitHub Pages。

1. 新建仓库并推送 `main` 分支；
2. 仓库 Settings → Pages → Source 选择 **GitHub Actions**；
3. 等待 Actions 完成，访问 `https://<用户名>.github.io/<仓库名>/`。

> 静态导出已处理子路径资源（`assetPrefix: "./"`、`public/.nojekyll`、chunk preload 等），部署在 `/<仓库名>/` 子路径下可直接使用。

## 验证

```bash
# 先启动 http://localhost:3000
python3 scripts/e2e_desktop.py   # 1440×900 全流程
python3 scripts/e2e_mobile.py    # 390×844 触屏全流程
```
