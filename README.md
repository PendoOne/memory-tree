# Memory Tree · 3D 互动生日贺卡

深夜森林里，一棵被暖金色灯光点亮的 3D 圣诞树。点灯 → 探索玻璃球里的回忆 → 拆开树下礼物读信 → 点亮树顶星星，收下专属生日祝福。

暗调梦幻童话风格，配色取自深森林绿 `#10291F`、墨绿 `#07130F`、暖金 `#D6AE61`、暗酒红 `#8A493D`、暖奶油白 `#E8DCC0`。

## 快速开始

```bash
npm install
npm run dev        # 开发：http://localhost:3000
npm run build && npm start   # 生产预览
```

需要 Node 18+（开发时使用 Node 22）。项目为纯前端静态页面 + 本地资源，无数据库、无后台、无支付。

## 替换成你的内容

所有文案和照片都与 3D 场景解耦，只需要改两个地方：

1. **`content/birthday.json`**
   - `recipient.name` / `sender.name`：收卡人、送礼人
   - `intro`：入场文案（默认 `A little magic is waiting for you...` / `Click to begin`）
   - `photos[]`：3–5 条回忆，每条含 `src`、`title`、`date`、`text`、`accent`（照片与文字一一对应）
   - `letter`：生日信件（标题、正文段落、落款）
   - `ending`：最终祝福；其中 `{name}`、`{sender}` 占位符会自动替换
2. **`public/photos/`**：把照片放进这个目录，并让 `photos[].src` 指向它们（例如 `/photos/memory-01.jpg`）。建议 4:5 竖图、宽约 1100px。

## 互动流程

| 阶段 | 交互 |
| --- | --- |
| 进入 | 暗场，点击 "Click to begin" 后串灯、玻璃球、礼物被依次点亮 |
| 探索 | 树上 4 个玻璃球（编号 01–04）均可点击，打开照片 + 专属文字，支持左右切换与键盘 Esc |
| 礼物 | 点击树下礼盒，盒盖弹开、信封升起，展开完整生日信 |
| 惊喜 | 点击树顶金星，星星点亮、整树变亮、金色粒子爆发，出现含姓名的最终祝福；点 "Share this wish" 会把当前亮灯场景与祝福合成 4:5 贺卡 PNG 保存到设备（手机优先唤起系统分享面板） |

手机与电脑共用同一套交互：移动端标签缩为编号圆点，照片与信件为底部抽屉，不依赖 hover。

## 技术栈

Next.js 15（App Router）· TypeScript · React Three Fiber · Three.js · @react-three/drei · @react-three/postprocessing · GSAP · Framer Motion · Tailwind CSS。

3D 场景全部程序化建模，不加载外部模型：InstancedMesh 枝叶、玻璃球 `MeshTransmissionMaterial`、五角星、礼盒、串灯、粒子，配合 Bloom、景深、ACES 色调映射与阴影。检测到软件渲染或移动端时会自动降级（关闭 DOF、降低分辨率与粒子数）。环境声由 Web Audio 实时合成，无需音频文件。

## 目录结构

```
app/                    layout、page、全局样式、favicon
content/birthday.json   客户定制内容（仅此一处改文案）
lib/                    content / tree 几何 / 程序化纹理 / 环境音 / 类型
components/
  BirthdayExperience.tsx  状态机与弹窗编排
  MemoryTree.tsx          Canvas、相机、灯光、树体、串灯、背景
  TreeOrnaments.tsx       可点击玻璃球
  GiftBox.tsx             礼盒与开盒动画
  GoldenStar.tsx          树顶星
  ParticleEffects.tsx     金色粒子
  PhotoViewer.tsx / LetterModal.tsx / BirthdayEnding.tsx
  IntroOverlay.tsx / Hud.tsx / icons.tsx
public/photos/          本地照片
scripts/                Playwright 桌面 / 移动端全流程验证脚本
screenshots/            验证截图
```

## 验证

```bash
# 先启动 http://localhost:3000
python3 scripts/e2e_desktop.py   # 1440×900 全流程
python3 scripts/e2e_mobile.py    # 390×844 触屏全流程
```