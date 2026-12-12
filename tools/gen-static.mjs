#!/usr/bin/env node
/**
 * 盛世普 · 静态文章页与 sitemap 生成器
 * 用法：node tools/gen-static.mjs
 *
 * 站点是 hash 路由 SPA，单页无法被搜索引擎逐篇收录；本脚本为每篇文章
 * 生成独立静态页 /a/<id>.html（复用站点同一套 CSS），并重建 sitemap.xml。
 * 每次新增文章后运行一次（SOP 第 5 步）。
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
globalThis.window = {};

const DATA_FILES = [
  "sites", "series", "articles", "articles-earn-a", "articles-earn-b",
  "articles-big-earn-a", "articles-big-earn-b", "articles-save-big-a", "articles-save-big-b"
];
DATA_FILES.forEach((f) => require(join(root, "data", f + ".js")));

const SITES = window.SITES_DATA;
const SERIES = window.SERIES_DATA;
const ALL = [
  window.ARTICLES_DATA, window.ARTICLES_EARN_A, window.ARTICLES_EARN_B,
  window.ARTICLES_BIG_EARN_A, window.ARTICLES_BIG_EARN_B,
  window.ARTICLES_SAVE_BIG_A, window.ARTICLES_SAVE_BIG_B
].flatMap((x) => (x && Array.isArray(x.articles) ? x.articles : []));

const DOMAIN = "https://" + (SITES.site && SITES.site.domain || "shengsipu.com");
const SITE_NAME = (SITES.site && SITES.site.name) || "盛世普";
const ICP = (SITES.site && SITES.site.icp) || "京ICP备XXXXXXXX号-1";
const TODAY = new Date().toISOString().slice(0, 10);

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function blockHTML(b) {
  if (!b || !b.t) return "";
  if (b.t === "h") return `<h3>${esc(b.text)}</h3>`;
  if (b.t === "p") return `<p>${esc(b.text)}</p>`;
  if (b.t === "ul") return `<ul>${(b.items || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  if (b.t === "steps") return `<div class="steps">${(b.items || []).map((x, i) =>
    `<div class="step"><span class="step__no">${i + 1}</span><span class="step__text">${esc(x)}</span></div>`).join("")}</div>`;
  if (b.t === "tip") return `<div class="atip">💡 ${esc(b.text)}</div>`;
  if (b.t === "warn") return `<div class="awarn">⚠️ ${esc(b.text)}</div>`;
  if (b.t === "quote") return `<div class="aquote">${esc(b.text)}</div>`;
  return "";
}

function seriesOf(a) {
  if (a.series) return SERIES.catalog.find((s) => s.id === a.series) || null;
  return a.cat === "省小钱" ? SERIES.catalog.find((s) => s.id === "cashback") : null;
}

const SHARE_BTNS = [
  ["native", "微信", "s-wx"], ["xhs", "小红书", "s-xhs"], ["weibo", "微博", "s-wb"],
  ["qzone", "QQ空间", "s-qq"], ["copy", "复制链接", "s-cp"]
].map(([k, label, cls]) =>
  `<button type="button" class="share__btn ${cls}" data-share="${k}">${label}</button>`).join("");

function shareSection(url, title, desc) {
  return `<section class="section"><div class="share" data-share-root data-share-url="${esc(url)}" data-share-title="${esc(title)}" data-share-desc="${esc(desc)}"><span class="share__label">分享</span>${SHARE_BTNS}</div></section>`;
}

function pageHTML(a) {
  const ser = seriesOf(a);
  const url = `${DOMAIN}/a/${a.id}.html`;
  const dateFull = "2026-" + (a.date || "12-12");
  const tags = (a.tags || []).map((t) => `<span>${esc(t)}</span>`).join("");
  const blocks = a.blocks.map(blockHTML).join("");
  const links = (a.links || []).map((l) =>
    `<a class="alink" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><span>${esc(l.name)}</span><span class="arr">前往 ›</span></a>`).join("");
  const seriesLink = ser
    ? `<a class="serlink" style="color:${esc(ser.color)}" href="${DOMAIN}/#articles">所属系列：${esc(ser.name)} ›</a>`
    : "";
  const related = ALL.filter((x) => x.id !== a.id && x.cat === a.cat).slice(0, 3).map((x) =>
    `<a class="news" href="${DOMAIN}/a/${x.id}.html"><div class="news__meta"><span class="news__cat">${esc(x.cat)}</span><span>${esc(x.date)}</span></div><h3 class="news__title">${esc(x.title)}</h3><p class="news__desc">${esc(x.excerpt)}</p></a>`).join("");
  const relatedSection = related
    ? `<section class="section"><div class="section__head"><h2 class="section__title"><span class="dot"></span>继续读</h2></div><div class="news-list">${related}</div></section>`
    : "";

  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.excerpt,
    datePublished: dateFull,
    inLanguage: "zh-CN",
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: DOMAIN + "/assets/icon-512.png" } },
    mainEntityOfPage: url,
    image: DOMAIN + "/" + a.cover,
    articleSection: a.cat
  };

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(a.title)} | ${esc(SITE_NAME)}</title>
<meta name="description" content="${esc(a.excerpt)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${esc(SITE_NAME)}">
<meta property="og:title" content="${esc(a.title)}">
<meta property="og:description" content="${esc(a.excerpt)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${DOMAIN}/${esc(a.cover)}">
<meta property="article:section" content="${esc(a.cat)}">
<link rel="icon" href="/favicon.ico?v=20261212">
<link rel="stylesheet" href="/assets/css/style.css">
<script defer src="/assets/js/share.js"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<div class="app">
<main class="main">
  <div class="artpage">
    <a class="artpage__back" href="/">‹ 返回${esc(SITE_NAME)}首页</a>
    <div class="artcover"><img src="/${esc(a.cover)}" alt="${esc(a.title)}"></div>
    <h1 class="arttitle">${esc(a.title)}</h1>
    <div class="artmeta">
      <span class="news__cat">${esc(a.cat)}</span>
      <span>${esc(a.date)}</span><span>·</span><span>${esc(a.read || "")}</span>
    </div>
    <div class="art__tags">${tags}</div>
    ${seriesLink}
    <div class="abody">${blocks}</div>
    ${shareSection(url, a.title, a.excerpt)}
    ${links ? `<section class="section"><div class="section__head"><h2 class="section__title"><span class="dot"></span>官方入口</h2></div><div class="alinks">${links}</div></section>` : ""}
    ${relatedSection}
  </div>
</main>
<footer class="site-footer">
  <p>© 2026 ${esc(SITE_NAME)} · ${esc(SITES.site && SITES.site.domain || "shengsipu.com")} · 消除信息差，过有品质的生活</p>
  <p><a href="https://beian.miit.gov.cn/" target="_blank" rel="nofollow noopener">${esc(ICP)}</a></p>
</footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
</div>
</body>
</html>
`;
}

mkdirSync(join(root, "a"), { recursive: true });
let n = 0;
for (const a of ALL) {
  writeFileSync(join(root, "a", a.id + ".html"), pageHTML(a), "utf8");
  n++;
}

// 重建 sitemap
const urls = [
  `<url><loc>${DOMAIN}/</loc><lastmod>${TODAY}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`
].concat(ALL.map((a) =>
  `<url><loc>${DOMAIN}/a/${a.id}.html</loc><lastmod>${TODAY}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`));
writeFileSync(join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.join("\n") + "\n</urlset>\n", "utf8");

console.log(`静态文章页: ${n} 篇（/a/<id>.html）| sitemap: ${urls.length} 条 URL`);
