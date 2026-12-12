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
let checks = 0;
function eq(name, actual, expected) {
  checks++;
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

const shot = '<img src="/assets/img/step.png" alt="打开后的界面">';
const shotHttps = '<img src="https://cdn.example.com/step.png" alt="官网截图">';
eq("站内截图保留 src 和 alt", sanitizeArticleHtml(shot), shot);
eq("https 截图保留", sanitizeArticleHtml(shotHttps), shotHttps);
eq("步骤旁的截图保留", sanitizeArticleHtml(
  '<div class="step"><span class="step__no">1</span><span class="step__text">打开</span>' + shot + "</div>"
), '<div class="step"><span class="step__no">1</span><span class="step__text">打开</span>' + shot + "</div>");
eq("丢掉 http 图片", sanitizeArticleHtml('<img src="http://cdn.example.com/a.png" alt="x" onerror="alert(1)">'), "");
eq("丢掉 data 图片", sanitizeArticleHtml('<img src="data:image/svg+xml,hi" alt="x">'), "");
eq("丢掉协议相对图片", sanitizeArticleHtml('<img src="//cdn.example.com/a.png" alt="x">'), "");
eq("图片不保留 onerror", sanitizeArticleHtml('<img src="/assets/img/a.png" alt="图" onerror="alert(1)">'),
  '<img src="/assets/img/a.png" alt="图">');

const video = '<video controls playsinline preload="metadata" src="/assets/video/step.mp4"></video>';
eq("站内 mp4 带控件", sanitizeArticleHtml('<video src="/assets/video/step.mp4" autoplay></video>'), video);
eq("https webm 带控件", sanitizeArticleHtml('<video src="https://cdn.example.com/step.webm"></video>'),
  '<video controls playsinline preload="metadata" src="https://cdn.example.com/step.webm"></video>');
eq("mp4 source 只留在 video 里", sanitizeArticleHtml(
  '<video><source src="/assets/video/step.mp4" type="video/mp4"></video>'
), '<video controls playsinline preload="metadata"><source src="/assets/video/step.mp4" type="video/mp4"></video>');
eq("丢掉非 mp4/webm 视频", sanitizeArticleHtml('<video src="/assets/video/step.mov"></video>'),
  '<video controls playsinline preload="metadata"></video>');
eq("丢掉 javascript 视频地址", sanitizeArticleHtml('<video src="javascript:alert(1)"></video>'),
  '<video controls playsinline preload="metadata"></video>');
eq("video 外面的 source 丢掉", sanitizeArticleHtml('<source src="/assets/video/step.mp4">'), "");
eq("iframe 嵌入仍然丢掉", sanitizeArticleHtml('<iframe src="https://www.youtube.com/embed/abc"></iframe><p>留</p>'), "<p>留</p>");
eq("embed 丢掉", sanitizeArticleHtml('<embed src="/assets/video/step.mp4">'), "");

eq("正文 https 链接可用", sanitizeArticleHtml('<a href="https://example.com/help">说明</a>'),
  '<a href="https://example.com/help" rel="noopener noreferrer">说明</a>');
eq("站内绝对路径链接可用", sanitizeArticleHtml('<a href="/a/yitao.html">一淘</a>'),
  '<a href="/a/yitao.html" rel="noopener noreferrer">一淘</a>');
eq("步骤文字里的链接可用", sanitizeArticleHtml(
  '<span class="step__text">去 <a href="https://example.com">官网</a></span>'
), '<span class="step__text">去 <a href="https://example.com" rel="noopener noreferrer">官网</a></span>');

const token = '<div class="token"><span class="token__text">口令ABC</span><button type="button" class="token__copy" data-copy-token>复制</button></div>';
eq("口令块可往返", sanitizeArticleHtml(token), token);
eq("口令按钮去掉 onclick", sanitizeArticleHtml(
  '<div class="token"><span class="token__text">口令ABC</span><button class="token__copy" onclick="alert(1)">复制</button></div>'
), token);
eq("普通按钮不保留", sanitizeArticleHtml('<button onclick="alert(1)">点我</button>'), "点我");

const rich = '<p>看图</p>' + shot + video + token + '<a href="/a/yitao.html" rel="noopener noreferrer">相关文章</a>';
eq("新片段清洗幂等", sanitizeArticleHtml(rich), rich);

if (failures.length) {
  console.error("失败 " + failures.length + " 项:\n" + failures.join("\n\n"));
  process.exit(1);
}
console.log("✔ 白名单清洗测试通过（" + checks + " 项）");
