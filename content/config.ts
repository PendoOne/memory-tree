/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  Memory Tree · 顶部配置区
 *  只需要改这一个对象，就能生成属于你的 3D 生日贺卡。
 *
 *  • name        收卡人姓名
 *  • from        送礼人姓名
 *  • memories    回忆列表，任意长度（默认 4 条，最多 8 条）；每条一张图 + 一句标题 + 一段话
 *  • letter      生日信件内容
 *  • unlockTime  定时解锁时间，例如 "2026-12-31T23:59:59+08:00"；留空 "" 表示不锁定
 *  • lang        默认界面语言："zh"（中文）或 "en"（English）
 *  • finalMessage 结尾页 & 贺卡上的专属祝福（可选，留空使用内置默认祝福）
 * ─────────────────────────────────────────────────────────────────────────────
 */
export type MemoryItem = {
  /** 照片路径：放在 public/ 下，或使用完整 https 链接 */
  img: string;
  title: string;
  text: string;
  /** 可选：玻璃球内的点缀色 */
  accent?: string;
};

export type LetterConfig = {
  /** 信纸顶部小标题（可选） */
  eyebrow?: string;
  title: string;
  salutation?: string;
  paragraphs: string[];
  signoff: string;
  signature?: string;
};

export type Language = "zh" | "en";

export const MAX_MEMORIES = 8;

export const CONFIG: {
  name: string;
  from: string;
  memories: MemoryItem[];
  letter: LetterConfig;
  unlockTime: string;
  lang: Language;
  finalMessage: string;
} = {
  name: "Emma",
  from: "Alex",
  memories: [
    {
      img: "photos/memory-01.jpg",
      title: "The night we found the lights",
      text: "You tugged my sleeve and pulled me down that narrow alley because you spotted the fairy lights from the corner. We stayed until the snow soaked through our gloves — and I remember thinking I'd follow you down any street, anywhere.",
      accent: "#D6AE61",
    },
    {
      img: "photos/memory-02.jpg",
      title: "Our cabin in the pines",
      text: "No signal, one fireplace, and a tiny kitchen that smelled of cinnamon. We played cards until midnight and you cheated shamelessly. It is still the softest, warmest place I have ever been.",
      accent: "#78A58C",
    },
    {
      img: "photos/memory-03.jpg",
      title: "That laugh of yours",
      text: "I cannot remember what I said to make you laugh like that, only that I would spend all my days trying to hear it again. The whole world goes quiet and golden when you smile with your eyes closed.",
      accent: "#C4745F",
    },
    {
      img: "photos/memory-04.jpg",
      title: "Two cups, one sunrise",
      text: "You always take the cup on the left. We sat on the windowsill with our shoulders touching and watched the sun climb over the pines. Somehow, ordinary mornings became my favorite part of us.",
      accent: "#E8DCC0",
    },
  ],
  letter: {
    eyebrow: "A letter kept beneath the tree",
    title: "To my dearest Emma,",
    salutation: "Happy birthday, my love.",
    paragraphs: [
      "I wanted to give you something that could not be wrapped in paper. So I gathered a few of our moments — the lights, the cabin, that laugh, all those ordinary mornings — and hung them on a tree.",
      "You have a way of making everything feel a little more alive. You notice the small beautiful things: the first snow on a windowsill, a song playing in a shop, the exact moment tea is warm enough to hold. Being loved by you has taught me to look up more often.",
      "I hope this year is gentle with you. I hope it is full of long dinners, spontaneous detours, and the kind of laughter that makes your cheeks hurt. And on the days that feel heavy, I hope you remember that you are deeply, endlessly loved.",
      "Thank you for being my favorite person to come home to. Here is to you, today and every day after.",
      "Now close your eyes, make a wish, and look up at the star.",
    ],
    signoff: "With all my love,",
    signature: "Alex",
  },
  unlockTime: "",
  lang: "zh",
  finalMessage:
    "May this year feel like golden light on a winter night — warm, a little magical, and full of moments worth keeping. I am so glad I get to spend them with you.",
};
