#!/usr/bin/env node
/**
 * 文章正文来源核对：bodyHtml、静态页、sitemap、首页验证标签。
 * 用法：node tools/test-body-html.mjs
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { sanitizeArticleHtml } = require(join(root, "assets/js/html-sanitize.js"));

globalThis.window = {};
["sites", "series", "articles", "articles-earn-a", "articles-earn-b",
  "articles-big-earn-a", "articles-big-earn-b", "articles-save-big-a", "articles-save-big-b"
].forEach((f) => require(join(root, "data", f + ".js")));

const ALL = [
  window.ARTICLES_DATA, window.ARTICLES_EARN_A, window.ARTICLES_EARN_B,
  window.ARTICLES_BIG_EARN_A, window.ARTICLES_BIG_EARN_B,
  window.ARTICLES_SAVE_BIG_A, window.ARTICLES_SAVE_BIG_B
].flatMap((x) => x.articles);

const errors = [];
const ids = ALL.map((a) => a.id);
if (ids.length !== 110) errors.push("文章数不是 110：" + ids.length);
if (new Set(ids).size !== ids.length) errors.push("文章 id 有重复");

for (const a of ALL) {
  if (a.blocks) errors.push(a.id + " 仍有 blocks");
  if (typeof a.bodyHtml !== "string" || !a.bodyHtml) errors.push(a.id + " 缺少 bodyHtml");
  if (a.bodyHtml && sanitizeArticleHtml(a.bodyHtml) !== a.bodyHtml) {
    errors.push(a.id + " 的 bodyHtml 还未清洗干净");
  }
  if (a.bodyHtml && /<\s*script|javascript\s*:|\bon[a-z]+\s*=/i.test(a.bodyHtml)) {
    errors.push(a.id + " 的 bodyHtml 含脚本或事件");
  }
  const file = readFileSync(join(root, "a", a.id + ".html"), "utf8");
  const open = '<div class="abody">';
  const start = file.indexOf(open);
  const marker = '</div>\n    <section class="section"><div class="share"';
  const end = start < 0 ? -1 : file.indexOf(marker, start);
  const inner = start < 0 || end < 0 ? null : file.slice(start + open.length, end);
  if (inner !== a.bodyHtml) errors.push(a.id + " 的静态页正文与 bodyHtml 不一致");
  if (!file.includes("https://shengsipu.com/a/" + a.id + ".html")) {
    errors.push(a.id + " 的 canonical 不是原网址");
  }
}

const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (locs.length !== 111) errors.push("sitemap 不是 111 条：" + locs.length);
if (locs[0] !== "https://shengsipu.com/") errors.push("sitemap 第一条不是首页");
ids.forEach((id, i) => {
  const want = "https://shengsipu.com/a/" + id + ".html";
  if (locs[i + 1] !== want) errors.push("sitemap 顺序或网址变化：" + want);
});

const home = readFileSync(join(root, "index.html"), "utf8");
const baidu = '<meta name="baidu-site-verification" content="codeva-1hHi7TGLtZ" />';
const sogou = '<meta name="sogou_site_verification" content="1aHx1wOBAd" />';
if (!home.includes(baidu)) errors.push("首页百度验证标签被改动");
if (!home.includes(sogou)) errors.push("首页搜狗验证标签被改动");
if (home.split(baidu).length !== 2 || home.split(sogou).length !== 2) {
  errors.push("首页验证标签不是各一条");
}

if (errors.length) {
  console.error("失败 " + errors.length + " 项:");
  errors.forEach((e) => console.error(" - " + e));
  process.exit(1);
}
console.log("✔ 110 篇 bodyHtml 与 /a/<id>.html 一致，网址与首页验证标签未变");
