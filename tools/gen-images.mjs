// 生成 assets/img/ 下的可复用封面插图（纯 SVG，无外部依赖）
// 运行：node tools/gen-images.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "assets", "img");
mkdirSync(outDir, { recursive: true });

const W = 750, H = 420;

// bg: 封面底色渐变；soft: 装饰圆颜色
const THEMES = {
  cashback: { bg: ["#2b6ef5", "#1c4ecf"] },
  shopping: { bg: ["#e0871e", "#c46a0a"] },
  food:     { bg: ["#e05a5a", "#c23a3a"] },
  travel:   { bg: ["#12a594", "#0a7a6c"] },
  taxi:     { bg: ["#3b82f6", "#1d4ed8"] },
  train:    { bg: ["#5b8dff", "#3559d6"] },
  pay:      { bg: ["#8b5cf6", "#6432cf"] },
  vip:      { bg: ["#f0a72e", "#d4820e"] },
  coupon:   { bg: ["#12a594", "#0d8578"] },
  grid:     { bg: ["#2b6ef5", "#2456c4"] }
};

// 图标：以简单几何形状绘制，居中，白色系
function icon(name) {
  switch (name) {
    case "cashback": // 硬币 + 循环返还箭头
      return `
  <circle cx="330" cy="215" r="86" fill="#fff"/>
  <circle cx="330" cy="215" r="62" fill="none" stroke="#2b6ef5" stroke-width="10"/>
  <path d="M305 200h50M305 222h50M330 178v70" stroke="#2b6ef5" stroke-width="9" stroke-linecap="round"/>
  <path d="M436 150a110 110 0 0 1 34 96" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".9"/>
  <path d="M452 232l18 20 22-16" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="196" cy="140" r="10" fill="#fff" opacity=".55"/>
  <circle cx="520" cy="330" r="14" fill="#fff" opacity=".35"/>`;
    case "shopping": // 购物袋 + 价签
      return `
  <path d="M250 160h180l22 190a24 24 0 0 1-24 26H252a24 24 0 0 1-24-26z" fill="#fff"/>
  <path d="M295 160a45 45 0 0 1 90 0" fill="none" stroke="#e0871e" stroke-width="12" stroke-linecap="round"/>
  <circle cx="340" cy="252" r="34" fill="#e0871e" opacity=".18"/>
  <g transform="rotate(24 520 250)">
    <rect x="480" y="212" width="86" height="76" rx="12" fill="#fff" opacity=".92"/>
    <circle cx="548" cy="230" r="7" fill="#e0871e"/>
  </g>
  <circle cx="212" cy="120" r="10" fill="#fff" opacity=".5"/>`;
    case "food": // 外卖碗 + 热气 + 筷子
      return `
  <path d="M255 218h200a100 100 0 0 1-200 0z" fill="#fff"/>
  <rect x="238" y="318" width="234" height="16" rx="8" fill="#fff" opacity=".75"/>
  <path d="M315 168c-10-18 10-26 0-44M365 168c-10-18 10-26 0-44" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/>
  <path d="M486 132l64 96M510 118l64 96" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".9"/>
  <circle cx="216" cy="140" r="9" fill="#fff" opacity=".5"/>`;
    case "travel": // 飞机 + 云
      return `
  <path d="M300 230l150-64a26 26 0 0 1 34 34l-64 150-38-56-56-38z" fill="#fff"/>
  <path d="M300 230l96 26-30 84" fill="#fff" opacity=".85"/>
  <circle cx="216" cy="150" r="22" fill="#fff" opacity=".35"/>
  <circle cx="520" cy="300" r="30" fill="#fff" opacity=".25"/>
  <circle cx="556" cy="140" r="12" fill="#fff" opacity=".5"/>`;
    case "taxi": // 小车 + 定位
      return `
  <rect x="240" y="210" width="220" height="76" rx="26" fill="#fff"/>
  <path d="M300 210l18-42h84l18 42z" fill="#fff" opacity=".9"/>
  <circle cx="292" cy="290" r="22" fill="#fff"/>
  <circle cx="408" cy="290" r="22" fill="#fff"/>
  <circle cx="292" cy="290" r="9" fill="#3b82f6"/>
  <circle cx="408" cy="290" r="9" fill="#3b82f6"/>
  <path d="M520 140a34 34 0 0 1 34 34c0 24-34 58-34 58s-34-34-34-58a34 34 0 0 1 34-34z" fill="#fff" opacity=".92"/>
  <circle cx="520" cy="174" r="12" fill="#3b82f6"/>`;
    case "train": // 列车 + 轨道
      return `
  <rect x="240" y="140" width="250" height="130" rx="34" fill="#fff"/>
  <rect x="270" y="168" width="70" height="46" rx="10" fill="#5b8dff" opacity=".85"/>
  <rect x="360" y="168" width="70" height="46" rx="10" fill="#5b8dff" opacity=".45"/>
  <circle cx="300" cy="286" r="18" fill="#fff"/>
  <circle cx="430" cy="286" r="18" fill="#fff"/>
  <path d="M210 330h330" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".7"/>
  <path d="M250 330l-20 24M330 330l-20 24M410 330l-20 24M490 330l-20 24" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45"/>`;
    case "pay": // 手机支付 + 硬币
      return `
  <rect x="280" y="120" width="150" height="250" rx="28" fill="#fff"/>
  <rect x="300" y="150" width="110" height="160" rx="12" fill="#8b5cf6" opacity=".16"/>
  <path d="M334 226l18 18 36-38" fill="none" stroke="#8b5cf6" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="468" cy="296" r="46" fill="#fff"/>
  <circle cx="468" cy="296" r="30" fill="none" stroke="#8b5cf6" stroke-width="8"/>
  <circle cx="222" cy="150" r="10" fill="#fff" opacity=".55"/>`;
    case "vip": // 会员卡 + 皇冠
      return `
  <rect x="240" y="210" width="270" height="150" rx="22" fill="#fff"/>
  <rect x="240" y="242" width="270" height="26" fill="#f0a72e" opacity=".28"/>
  <path d="M340 168l30-52 30 40 30-40 30 52z" fill="#fff"/>
  <circle cx="400" cy="182" r="8" fill="#fff"/>
  <circle cx="300" cy="316" r="16" fill="#f0a72e" opacity=".4"/>
  <rect x="330" y="304" width="120" height="14" rx="7" fill="#f0a72e" opacity=".35"/>`;
    case "coupon": // 优惠券票券
      return `
  <rect x="240" y="168" width="270" height="120" rx="18" fill="#fff"/>
  <circle cx="240" cy="228" r="16" fill="#12a594"/>
  <circle cx="510" cy="228" r="16" fill="#12a594"/>
  <path d="M368 176v104" stroke="#12a594" stroke-width="7" stroke-dasharray="10 12" stroke-linecap="round"/>
  <path d="M282 208h56M282 232h56M282 256h36" stroke="#12a594" stroke-width="9" stroke-linecap="round" opacity=".65"/>
  <path d="M408 208h64M408 232h44M408 256h56" stroke="#12a594" stroke-width="9" stroke-linecap="round" opacity=".65"/>
  <circle cx="216" cy="130" r="10" fill="#fff" opacity=".5"/>`;
    case "grid": // 手机 + 应用网格
      return `
  <rect x="300" y="110" width="160" height="260" rx="30" fill="#fff"/>
  <g fill="#2b6ef5">
    <rect x="322" y="140" width="38" height="38" rx="10" opacity=".85"/>
    <rect x="370" y="140" width="38" height="38" rx="10" opacity=".55"/>
    <rect x="418" y="140" width="24" height="38" rx="10" opacity=".3"/>
    <rect x="322" y="190" width="38" height="38" rx="10" opacity=".4"/>
    <rect x="370" y="190" width="38" height="38" rx="10" opacity=".7"/>
    <rect x="322" y="240" width="86" height="14" rx="7" opacity=".25"/>
  </g>
  <circle cx="540" cy="160" r="14" fill="#fff" opacity=".5"/>`;
    default:
      return `<circle cx="375" cy="210" r="80" fill="#fff" opacity=".9"/>`;
  }
}

function makeSvg(name) {
  const t = THEMES[name];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${name}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${t.bg[0]}"/>
      <stop offset="1" stop-color="${t.bg[1]}"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="620" cy="70" r="110" fill="#fff" opacity=".08"/>
  <circle cx="90" cy="360" r="80" fill="#fff" opacity=".07"/>
  <circle cx="375" cy="212" r="170" fill="#fff" opacity=".12"/>
  <g transform="translate(375 212) scale(1.02) translate(-375 -212)">${icon(name)}
  </g>
</svg>
`;
}

for (const name of Object.keys(THEMES)) {
  writeFileSync(join(outDir, `cover-${name}.svg`), makeSvg(name), "utf8");
}
console.log("generated:", Object.keys(THEMES).map(n => `cover-${n}.svg`).join(", "));
