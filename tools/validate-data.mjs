#!/usr/bin/env node
/**
 * 集站 Hub / 盛世普 · 内容数据校验
 * 用法：node tools/validate-data.mjs
 * 校验：JS 语法之外的「内容完整性」——id 唯一、系列归属、封面存在、bodyHtml 已清洗。
 * 新增文章 / 系列后先跑一遍再提交。
 */
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { sanitizeArticleHtml } = require(join(root, "assets/js/html-sanitize.js"));
globalThis.window = {};

const FILES = [
  "data/sites.js",
  "data/series.js",
  "data/articles.js",
  "data/articles-earn-a.js",
  "data/articles-earn-b.js",
  "data/articles-big-earn-a.js",
  "data/articles-big-earn-b.js",
  "data/articles-save-big-a.js",
  "data/articles-save-big-b.js",
  "data/news.js"
];
FILES.forEach((f) => require(join(root, f)));

const SITES = window.SITES_DATA;
const SERIES = window.SERIES_DATA;
const NEWS = window.NEWS_DATA;
const ALL = [
  window.ARTICLES_DATA,
  window.ARTICLES_EARN_A,
  window.ARTICLES_EARN_B,
  window.ARTICLES_BIG_EARN_A,
  window.ARTICLES_BIG_EARN_B,
  window.ARTICLES_SAVE_BIG_A,
  window.ARTICLES_SAVE_BIG_B
].flatMap((x) => (x && Array.isArray(x.articles) ? x.articles : []));

const errors = [];
const warn = (msg) => errors.push(msg);
const catNames = new Set((SITES.categories || []).map((c) => c.name));
const seriesIds = new Set((SERIES.catalog || []).map((s) => s.id));

function seriesOf(a) {
  if (a.series) return SERIES.catalog.find((s) => s.id === a.series) || null;
  return a.cat === "省小钱" ? SERIES.catalog.find((s) => s.id === "cashback") : null;
}

// 1. 文章 id 全局唯一
const ids = ALL.map((a) => a.id);
const dup = ids.filter((v, i) => ids.indexOf(v) !== i);
if (dup.length) warn("重复的文章 id: " + [...new Set(dup)].join(", "));

// 2. 必填字段 / 分类 / 系列
for (const a of ALL) {
  const required = ["id", "cat", "title", "excerpt", "cover", "bodyHtml"];
  if (!(a.cat === "省小钱" && !a.series)) required.push("series");
  const miss = required.filter((k) => !a[k]);
  if (miss.length) warn(`文章 ${a.id || "?"} 缺字段: ${miss.join(",")}`);
  if (a.blocks) warn(`文章 ${a.id} 仍使用 blocks，正文应改为 bodyHtml`);
  if (typeof a.bodyHtml === "string" && sanitizeArticleHtml(a.bodyHtml) !== a.bodyHtml) {
    warn(`文章 ${a.id} 的 bodyHtml 含未允许的标签或属性，请运行 node tools/normalize-articles.mjs`);
  }
  if (!catNames.has(a.cat)) warn(`文章 ${a.id} 分类不存在: ${a.cat}`);
  if (a.cat === "省小钱" && !a.series) continue; // 默认 cashback
  if (a.series && !seriesIds.has(a.series)) warn(`文章 ${a.id} 系列不存在: ${a.series}`);
  if (!a.series && a.cat !== "省小钱") warn(`文章 ${a.id} 未指定 series`);
}

// 3. 封面存在
for (const a of ALL) {
  if (a.cover && !existsSync(join(root, a.cover))) warn(`文章 ${a.id} 封面缺失: ${a.cover}`);
}

// 4. 资讯分类
for (const n of NEWS.items || []) {
  if (!catNames.has(n.cat)) warn(`资讯分类不存在: ${n.cat} / ${n.title}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(n.date || ""))) {
    warn(`资讯日期需为 YYYY-MM-DD（用于倒序排列）: ${n.title}`);
  }
}

// 5. 站点配置
if (!SITES.site || !SITES.site.name) warn("data/sites.js 缺少 site 配置（站点名/域名/备案号）");

// 6. 系列统计
const counts = {};
for (const a of ALL) {
  const s = seriesOf(a);
  counts[s ? s.id : "(无系列)"] = (counts[s ? s.id : "(无系列)"] || 0) + 1;
}

console.log("== 盛世普 内容校验 ==");
console.log(`文章总数: ${ALL.length} | 站点总数: ${
  (SITES.categories || []).reduce((n, c) => n + (c.sites || []).length, 0)
} | 资讯: ${(NEWS.items || []).length} | 系列: ${(SERIES.catalog || []).length}`);
console.log("各系列文章数:", JSON.stringify(counts, null, 2));

if (errors.length) {
  console.error("\n发现 " + errors.length + " 个问题:");
  errors.forEach((e) => console.error(" - " + e));
  process.exit(1);
}
console.log("\n✔ 校验通过");
