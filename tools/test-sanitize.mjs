#!/usr/bin/env node
/**
 * 正文白名单清洗测试。用法：node tools/test-sanitize.mjs
 */
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { blocksToHtml } from "./normalize-articles.mjs";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { sanitizeArticleHtml } = require(join(root, "assets/js/html-sanitize.js"));

const failures = [];
function eq(name, actual, expected) {
  if (actual !== expected) failures.push(name + "\n  实际: " + actual + "\n  期望: " + expected);
}

const sample = blocksToHtml([
  { t: "p", text: "先说结论：a & b <c> 引号\"和'" },
  { t: "h", text: "小标题" },
  { t: "ul", items: ["要点一", "要点二"] },
  { t: "steps", items: ["打开 App", "确认"] },
  { t: "tip", text: "顺手做" },
  { t: "warn", text: "别先交钱" },
  { t: "quote", text: "信息对称一点" }
]);
eq("积木转 HTML 后再清洗保持原样", sanitizeArticleHtml(sample), sample);
eq("清洗幂等", sanitizeArticleHtml(sanitizeArticleHtml(sample)), sample);

eq("去掉 script", sanitizeArticleHtml("<p>好</p><script>alert(1)</script>"), "<p>好</p>");
eq("去掉事件", sanitizeArticleHtml('<p onclick="alert(1)" class="x">好</p>'), "<p>好</p>");
eq("丢掉 javascript 链接但留下文字", sanitizeArticleHtml('<a href="javascript:alert(1)">文字</a>'), "文字");
eq("丢掉编码后的 javascript 链接", sanitizeArticleHtml('<a href="&#106;avascript:alert(1)">x</a>'), "x");
eq("丢掉 data 链接", sanitizeArticleHtml('<a href="data:text/html,hi">x</a>'), "x");
eq("安全链接补上 rel", sanitizeArticleHtml('<a href="https://example.com/a?b=1&amp;c=2" onclick="alert(1)">链</a>'),
  '<a href="https://example.com/a?b=1&amp;c=2" rel="noopener noreferrer">链</a>');
eq("只留允许的 class", sanitizeArticleHtml('<div class="steps evil" onmouseover="alert(1)">ok</div>'),
  '<div class="steps">ok</div>');
eq("图片和 onerror 不进入结果", sanitizeArticleHtml('<img src=x onerror=alert(1)><p>留</p>'), "<p>留</p>");
eq("iframe 整段丢掉", sanitizeArticleHtml('<p>留</p><iframe src="https://evil.example"></iframe>'), "<p>留</p>");
eq("svg 里的 script 不执行也不漏文本", sanitizeArticleHtml("<svg><script>alert(1)</script></svg><p>留</p>"), "<p>留</p>");
eq("style 整段丢掉", sanitizeArticleHtml("<style>body{display:none}</style><p>留</p>"), "<p>留</p>");
eq("步骤标记原样保留", sanitizeArticleHtml('<div class="atip">💡 顺手做</div>'), '<div class="atip">💡 顺手做</div>');

if (failures.length) {
  console.error("失败 " + failures.length + " 项:\n" + failures.join("\n\n"));
  process.exit(1);
}
console.log("✔ 白名单清洗测试通过（" + 14 + " 项）");
