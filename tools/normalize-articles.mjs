#!/usr/bin/env node
/**
 * 盛世普 · 文章正文清洗 / 从旧 blocks 迁到 bodyHtml
 * 用法：node tools/normalize-articles.mjs
 *
 * - 仍是 blocks 的文章：按原渲染规则转成 HTML，并与已生成的 /a/<id>.html 对照
 * - 已是 bodyHtml 的文章：再跑一遍白名单，去掉脚本和事件属性
 * 写入 data/articles*.js。不改 id，不改 /a/ 文件名。
 */
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { sanitizeArticleHtml } = require(join(root, "assets/js/html-sanitize.js"));

const FILES = [
  ["data/articles.js", "ARTICLES_DATA"],
  ["data/articles-earn-a.js", "ARTICLES_EARN_A"],
  ["data/articles-earn-b.js", "ARTICLES_EARN_B"],
  ["data/articles-big-earn-a.js", "ARTICLES_BIG_EARN_A"],
  ["data/articles-big-earn-b.js", "ARTICLES_BIG_EARN_B"],
  ["data/articles-save-big-a.js", "ARTICLES_SAVE_BIG_A"],
  ["data/articles-save-big-b.js", "ARTICLES_SAVE_BIG_B"]
];

export function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** 与迁移前 gen-static / app.js 的 blockHTML 同一套标签，保证版式不变。 */
export function blocksToHtml(blocks) {
  return (blocks || []).map((b) => {
    if (!b || !b.t) return "";
    if (b.t === "h") return `<h3>${esc(b.text)}</h3>`;
    if (b.t === "p") return `<p>${esc(b.text)}</p>`;
    if (b.t === "ul") return `<ul>${(b.items || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    if (b.t === "steps") {
      return `<div class="steps">${(b.items || []).map((x, i) =>
        `<div class="step"><span class="step__no">${i + 1}</span><span class="step__text">${esc(x)}</span></div>`).join("")}</div>`;
    }
    if (b.t === "tip") return `<div class="atip">💡 ${esc(b.text)}</div>`;
    if (b.t === "warn") return `<div class="awarn">⚠️ ${esc(b.text)}</div>`;
    if (b.t === "quote") return `<div class="aquote">${esc(b.text)}</div>`;
    return "";
  }).join("");
}

function extractAbody(id) {
  let file;
  try {
    file = readFileSync(join(root, "a", id + ".html"), "utf8");
  } catch (e) {
    return null;
  }
  const open = '<div class="abody">';
  const start = file.indexOf(open);
  const marker = '</div>\n    <section class="section"><div class="share"';
  const end = start < 0 ? -1 : file.indexOf(marker, start);
  if (start < 0 || end < 0) return null;
  return file.slice(start + open.length, end);
}

function jsTemplate(html) {
  const safe = String(html)
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029")
    .replace(/<\/(script)/gi, "<\\/$1");
  return "`" + safe + "`";
}

function jsInlineObject(o) {
  return "{ " + Object.keys(o).map((k) => k + ": " + JSON.stringify(o[k])).join(", ") + " }";
}

function jsValue(v) {
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean" || v == null) {
    return JSON.stringify(v);
  }
  if (Array.isArray(v)) {
    if (!v.length) return "[]";
    if (v.every((x) => typeof x === "string")) return "[" + v.map((x) => JSON.stringify(x)).join(", ") + "]";
    return "[\n" + v.map((x) => "        " + jsInlineObject(x)).join(",\n") + "\n      ]";
  }
  return JSON.stringify(v);
}

function emitArticle(a) {
  const preferred = ["id", "cat", "series", "cover", "date", "read", "tags", "title", "excerpt", "links", "bodyHtml"];
  const rest = Object.keys(a).filter((k) => k !== "blocks" && !preferred.includes(k));
  const keys = preferred.filter((k) => a[k] !== undefined).concat(rest);
  const lines = keys.map((k) => {
    if (k === "bodyHtml") return "      bodyHtml: " + jsTemplate(a.bodyHtml);
    return "      " + k + ": " + jsValue(a[k]);
  });
  return "    {\n" + lines.join(",\n") + "\n    }";
}

function emitRoot(globalName, data) {
  const parts = [];
  if (data.updatedAt) parts.push("  updatedAt: " + JSON.stringify(data.updatedAt));
  parts.push("  articles: [\n" + data.articles.map(emitArticle).join(",\n") + "\n  ]");
  return "window." + globalName + " = {\n" + parts.join(",\n") + "\n};\n";
}

function firstDiff(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) return i;
  }
  return n;
}

function loadAll() {
  globalThis.window = {};
  const loaded = [];
  for (const [file, key] of FILES) {
    const abs = join(root, file);
    require(abs);
    loaded.push({ file, key, abs, data: globalThis.window[key], src: readFileSync(abs, "utf8") });
  }
  return loaded;
}

function main() {
  const errors = [];
  let converted = 0;
  let cleaned = 0;
  const loaded = loadAll();
  const articles = loaded.flatMap((x) => x.data.articles || []);

  for (const a of articles) {
    if (Array.isArray(a.blocks) && (typeof a.bodyHtml !== "string" || !a.bodyHtml)) {
      const html = blocksToHtml(a.blocks);
      const fromFile = extractAbody(a.id);
      if (fromFile == null) errors.push(a.id + ": 找不到现有 /a/" + a.id + ".html 的正文");
      else if (html !== fromFile) {
        const at = firstDiff(html, fromFile);
        errors.push(a.id + ": 积木转 HTML 与现有静态页不一致，位置 " + at);
      }
      const clean = sanitizeArticleHtml(html);
      if (clean !== html) errors.push(a.id + ": 白名单改变了由积木转出的 HTML");
      a.bodyHtml = clean;
      delete a.blocks;
      converted++;
      continue;
    }
    if (typeof a.bodyHtml !== "string" || !a.bodyHtml.trim()) {
      errors.push(a.id + ": 缺少 bodyHtml");
      continue;
    }
    const clean = sanitizeArticleHtml(a.bodyHtml);
    if (clean !== a.bodyHtml) {
      a.bodyHtml = clean;
      cleaned++;
    }
    delete a.blocks;
  }

  if (errors.length) {
    console.error("未写入文件。发现 " + errors.length + " 个问题:");
    errors.forEach((e) => console.error(" - " + e));
    process.exit(1);
  }

  let written = 0;
  for (const item of loaded) {
    const idx = item.src.indexOf("window.");
    if (idx < 0) {
      console.error(item.file + " 缺少 window. 赋值");
      process.exit(1);
    }
    const next = item.src.slice(0, idx) + emitRoot(item.key, item.data);
    if (next !== item.src) {
      writeFileSync(item.abs, next, "utf8");
      written++;
    }
  }

  console.log("文章 " + articles.length + " 篇 | 从 blocks 迁入 " + converted + " 篇 | 再次清洗 " + cleaned + " 篇 | 写入 " + written + " 个文件");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
