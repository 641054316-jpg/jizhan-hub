#!/usr/bin/env node
/**
 * 盛世普 · Tab 交互冒烟测试（jsdom）
 * 用法：node tools/test-tabs.mjs
 * 把整站脚本按 index.html 的加载顺序注入执行，模拟点击四个底部 Tab，
 * 检查路由、渲染与 JS 错误；再测资讯页分类筛选。
 */
import jsdomPkg from "jsdom";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { JSDOM, VirtualConsole } = jsdomPkg;

const vc = new VirtualConsole();
const errors = [];
vc.on("jsdomError", (e) => {
  const msg = String(e && e.message ? e.message : e);
  if (msg.includes("window.scrollTo")) return; // jsdom 未实现的噪音
  errors.push(msg.split("\n")[0].slice(0, 160));
});
vc.on("error", (...a) => errors.push("console.error: " + a.map(String).join(" ").slice(0, 160)));

const dom = new JSDOM(readFileSync(join(root, "index.html"), "utf8"), {
  runScripts: "dangerously",
  url: "https://shengsipu.com/",
  pretendToBeVisual: true,
  virtualConsole: vc
});
const w = dom.window;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// jsdom 缺口垫片（真实浏览器均有）：matchMedia / scrollTo
if (typeof w.matchMedia !== "function") {
  w.matchMedia = function (q) {
    return { matches: false, media: q, addListener() {}, removeListener() {},
      addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } };
  };
}
w.scrollTo = function () {};

// index.html 的 <script src> 不会被 jsdom 加载（无资源加载器），
// 按相同顺序注入执行，等价于真实加载
const SCRIPTS = [
  "data/sites.js", "data/series.js", "data/news.js", "data/articles.js",
  "data/articles-earn-a.js", "data/articles-earn-b.js",
  "data/articles-big-earn-a.js", "data/articles-big-earn-b.js",
  "data/articles-save-big-a.js", "data/articles-save-big-b.js",
  "assets/js/html-sanitize.js", "assets/js/app.js", "assets/js/share.js"
];
try {
  for (const s of SCRIPTS) {
    w.eval(readFileSync(join(root, s), "utf8") + `\n//# sourceURL=${s}`);
  }
} catch (e) {
  console.log("脚本注入错误:", String(e && e.message || e).slice(0, 300));
  process.exit(1);
}

const main = w.document.getElementById("main");
const has = (s) => main.innerHTML.indexOf(s) !== -1;

async function clickTab(name) {
  const tab = w.document.querySelector('a[data-tab="' + name + '"]');
  if (!tab) return console.log(`[Bug] 找不到 ${name} tab`);
  tab.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  await sleep(120);
  if (w.location.hash !== "#/" + name) w.location.hash = "#/" + name; // 兜底锚点
  await sleep(120);
}

console.log("== 盛世普 Tab 冒烟测试 ==");
const checks = [
  ["home", "首页", ["四大分类", "推荐站点"]],
  ["cats", "分类", ["赚小钱"]],
  ["news", "资讯", ["资讯 · ", "国家税务总局"]],
  ["me", "我的", ["外观", "清空收藏"]]
];
for (const [route, label, needles] of checks) {
  errors.length = 0;
  await clickTab(route);
  const el = w.document.querySelector('a[data-tab="' + route + '"]');
  const active = el && el.classList.contains("is-active");
  const missing = needles.filter((n) => !has(n));
  console.log(
    `[${label}] hash=${w.location.hash} tab高亮=${active ? "是" : "否"} 渲染=${missing.length ? "缺失:" + missing.join(",") : "完整"} 错误=${errors.length ? errors.join(" | ") : "无"}`
  );
}

// 资讯页：分类筛选 chip
errors.length = 0;
await clickTab("news");
const chip = w.document.querySelector('.chip[data-cat="earn-small"]');
if (chip) {
  chip.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  await sleep(150);
  console.log(`[资讯筛选] 点「赚小钱」chip -> 个税条目渲染=${has("个税年度汇算") ? "正常" : "失败"} 错误=${errors.length ? errors.join(" | ") : "无"}`);
} else {
  console.log("[资讯筛选] chips 缺失（renderChips 未渲染）");
}
console.log("== 测试结束 ==");
