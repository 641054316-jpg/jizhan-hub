#!/usr/bin/env node
/**
 * 盛世普 · 每日更新排班
 * 用法：node tools/daily-update.mjs
 * 规则：按「最久未更新优先」轮换 15 个系列，输出今日应更新的系列、
 * 该系列现有文章、建议动作与质检清单。只读，不修改任何数据文件。
 */
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
globalThis.window = {};
["sites", "series", "articles", "articles-earn-a", "articles-earn-b",
  "articles-big-earn-a", "articles-big-earn-b", "articles-save-big-a", "articles-save-big-b"
].forEach((f) => require(join(root, "data", f + ".js")));

const SERIES = window.SERIES_DATA.catalog;
const ALL = [window.ARTICLES_DATA, window.ARTICLES_EARN_A, window.ARTICLES_EARN_B,
  window.ARTICLES_BIG_EARN_A, window.ARTICLES_BIG_EARN_B,
  window.ARTICLES_SAVE_BIG_A, window.ARTICLES_SAVE_BIG_B
].flatMap((x) => (x && Array.isArray(x.articles) ? x.articles : []));

function toMonthDay(d) {
  const [m, day] = String(d || "01-01").split("-");
  return Date.UTC(2000, Number(m) - 1 || 0, Number(day) || 1);
}
function seriesOf(a) {
  if (a.series) return a.series;
  return a.cat === "省小钱" ? "cashback" : null;
}

const TODAY = new Date();
const stamp = TODAY.toISOString().slice(0, 10);
const stats = SERIES.map((s) => {
  const arts = ALL.filter((a) => seriesOf(a) === s.id);
  const latest = arts.reduce((m, a) => (toMonthDay(a.date) > toMonthDay(m) ? a.date : m), "01-01");
  return { id: s.id, name: s.name, count: arts.length, latest, latestTs: toMonthDay(latest) };
}).sort((a, b) => a.latestTs - b.latestTs || a.count - b.count);

const due = stats[0];
console.log("== 盛世普 · 每日更新排班 ==");
console.log("今天:", stamp);
console.log("");
console.log("→ 今日优先系列:", due.name, "(" + due.id + ")");
console.log("  现有文章:", due.count, "篇 | 最近更新:", due.latest);
console.log("");
console.log("轮换队列（最久未更新优先，前 5）:");
stats.slice(0, 5).forEach((s, i) =>
  console.log(`  ${i + 1}. ${s.name} (${s.id}) — ${s.count} 篇，最近 ${s.latest}`));
console.log("");
console.log("每日七步：取排班 → 选题 → 核对官方事实 → 撰写(提示词库 docs/series-sop.md §六)");
console.log("          → 写入 data/articles*.js 的 bodyHtml → normalize + validate + gen-static → 提交推送并发布");
console.log("");
console.log("质检清单：三铁律 ✔ / 官方入口可打开 ✔ / 无承诺性表述 ✔ / 正文版式齐全 ✔");
