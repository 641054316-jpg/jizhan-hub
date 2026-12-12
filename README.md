# 盛世普（ShengSiPu）

> 消除信息差，让每个人都能过上更有品质的生活。
> 线上站点：https://shengsipu.com

移动端优先的资讯与攻略门户，纯静态站点（HTML + CSS + 原生 JS），无构建步骤、无外部依赖。

## 四大分类

| 分类 | 定位 | 内容 |
| --- | --- | --- |
| **赚小钱** | 副业 · 零散收入 | 官方任务、AI 数据众包、同城配送、日结兼职、内容变现、APP 网赚辨别 |
| **省小钱** | 返利 · 比价 · 优惠 | 购物返利、外卖红包、酒店比价、历史价格查询 |
| **赚大钱** | 长期理财 · 自我增值 | 红利低波指数、理财知识、资产配置、投资自己 |
| **省大钱** | 风险兜底 · 健康防线 | 保险配置、养生作息、锻炼健身、有害习惯与食品识别 |

## 内容主干：分类 → 系列 → 文章

- **分类**：四大分类（`data/sites.js`）
- **系列**：选题方向（`data/series.js`），当前 15 个：电商返利、官方任务中心、
  AI 数据众包、同城众包配送、日结与短期工、内容创作变现、APP 网赚与辨别、
  红利低波指数、理财知识、资产配置、投资自己、保险配置、养生与作息、
  锻炼健身、有害习惯与食品
- **文章**：图文攻略（`data/articles*.js`）。正文来源是 `bodyHtml`（超文本，可含步骤截图、自托管视频、链接和可复制口令），通过 `series` 字段归入系列。生成页 `/a/<id>.html` 由脚本写出，不要手改

两份主干文档：

- `docs/content-roadmap.md` — 架构、选题池、库存
- `docs/series-sop.md` — **SOP 与提示词库**（系列风格、改写方法、每日更新七步、质检清单）

## 目录结构

```
.
├── index.html              # 单页壳：品牌 / SEO 头部 / 静态内容回退 / 备案页脚
├── manifest.webmanifest    # PWA 清单
├── robots.txt / sitemap.xml / llms.txt   # SEO / GEO（AI 搜索友好）
├── a/                      # 每篇文章的静态页 /a/<id>.html（可被搜索引擎收录）
├── assets/
│   ├── css/style.css       # 全部样式（深色模式、安全区适配）
│   ├── js/app.js           # hash 路由 + 渲染 + 收藏 / 主题
│   ├── js/html-sanitize.js # 文章正文白名单清洗（站内与静态生成共用）
│   ├── img/                # 攻略封面图库（18 张可复用 SVG）
│   ├── icon.svg / icon-192.png / icon-512.png
│   └── icon.svg
├── data/
│   ├── sites.js            # 站点配置（名称 / 域名 / ICP）+ 分类 + 站点清单
│   ├── series.js           # 攻略系列目录（内容主干）
│   ├── articles.js         # 省小钱：电商返利系列（20 篇）
│   ├── articles-earn-a.js  # 赚小钱：官方任务 / AI 众包 / 外卖众包（15 篇）
│   ├── articles-earn-b.js  # 赚小钱：日结兼职 / 内容创作 / APP 网赚（15 篇）
│   ├── articles-big-earn-a.js  # 赚大钱：红利低波 / 理财知识（17 篇）
│   ├── articles-big-earn-b.js  # 赚大钱：资产配置 / 投资自己（13 篇）
│   ├── articles-save-big-a.js  # 省大钱：保险配置 / 养生作息（15 篇）
│   ├── articles-save-big-b.js  # 省大钱：锻炼健身 / 有害习惯（15 篇）
│   └── news.js             # 资讯简报（官方机构来源，日期倒序，分类筛选）
├── docs/
│   ├── content-roadmap.md  # 内容主干文档
│   └── series-sop.md       # SOP 与提示词库（每日更新机制）
├── tools/
│   ├── gen-images.mjs      # 封面图库生成
│   ├── gen-static.mjs      # 由 bodyHtml 生成 /a/<id>.html 静态页 + sitemap.xml
│   ├── normalize-articles.mjs  # 把正文清洗成允许的 HTML；旧 blocks 也在这里迁入
│   ├── test-tabs.mjs       # jsdom Tab 交互冒烟测试（node tools/test-tabs.mjs）
│   ├── test-sanitize.mjs   # 正文白名单清洗测试
│   ├── test-body-html.mjs  # 核对 bodyHtml、静态页、sitemap、首页验证标签
│   ├── daily-update.mjs    # 每日更新排班（最久未更新的系列优先）
│   └── validate-data.mjs   # 内容数据校验
└── favicon.ico
```

## 本地预览

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080
```

## 每日更新（SOP 摘要）

```bash
node tools/daily-update.mjs    # 1. 取排班：今日该更新哪个系列
# 2-4. 选题 → 核对官方事实 → 按提示词库撰写（docs/series-sop.md §六）
# 5. 把正文写入对应 data/articles*.js 的 bodyHtml（不要手改 /a/<id>.html）
node tools/normalize-articles.mjs  # 6a. 白名单清洗
node tools/validate-data.mjs       # 6b. 内容校验
node tools/gen-static.mjs          # 6c. 重建静态文章页与 sitemap
# 7. git 提交推送 → 更新线上
```

## SEO / GEO

- 每篇文章独立静态页 `/a/<id>.html`（含 Article JSON-LD、canonical、OG 标签），正文与站内详情共用 `bodyHtml`
- 首页含 WebSite/Organization JSON-LD、canonical、OG；无 JS 也有完整静态内容
- `robots.txt` + `sitemap.xml`（110+ URL）+ `llms.txt`（AI 搜索引擎引用）
- 页脚含 ICP 备案号「粤ICP备2026182956号-1」（单一数据源 `data/sites.js` 的 `site.icp`）
- 浏览器标签：盛世普·生财有道·消除信息差；站点图标为「财神」版（SVG + 192/512 PNG + favicon.ico）

## 文章分享

每篇文章底部有分享条（SPA 与静态页一致），逻辑在 `assets/js/share.js`：

- 微信：系统分享面板；微信内置浏览器提示「右上角 ··· 转发」
- 小红书：复制「标题 + 摘要 + 链接」，粘贴发布
- 微博 / QQ空间：官方分享端点弹窗
- 复制链接：分享地址用静态页永久链接 `https://shengsipu.com/a/<id>.html`

## 部署

纯静态文件。线上通过 nginx 容器镜像部署（`.sealos/` 下 Dockerfile.site + nginx-site.conf，
配置在独立路径由 CMD 显式加载，绕开平台 ConfigMap 对 /etc/nginx/nginx.conf 的挂载覆盖），
更新流程：改内容 → `gen-static.mjs` → 提交 → 构建镜像 → ship_update。
