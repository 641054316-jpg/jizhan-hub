# 集站 Hub

> 消除信息差，让每个人都能过上更有品质的生活。

移动端优先的资讯与导航门户，纯静态站点（HTML + CSS + 原生 JS），无构建步骤、无外部依赖。

## 四大分类

| 分类 | 定位 | 内容 |
| --- | --- | --- |
| **赚小钱** | 副业 · 零散收入 | 官方任务、AI 数据众包、同城配送、日结兼职、内容变现、APP 网赚辨别 |
| **省小钱** | 返利 · 比价 · 优惠 | 购物返利、外卖红包、酒店比价、历史价格查询 |
| **赚大钱** | 长期理财 · 自我增值 | 指数定投、资产配置、技能与通识课程 |
| **省大钱** | 保险 · 风险兜底 | 重疾险、医疗险、医保查询与投保避坑 |

## 内容主干：分类 → 系列 → 文章

攻略内容按三级组织，保证栏目可以长期扩展而不乱：

- **分类**：四大分类（`data/sites.js`）
- **系列**：选题方向（`data/series.js`），当前 7 个：电商返利、官方任务中心、
  AI 数据众包、同城众包配送、日结与短期工、内容创作变现、APP 网赚与辨别
- **文章**：图文攻略（`data/articles*.js`），通过 `series` 字段归入系列

架构、选题池、写作规范与更新流程的完整说明见 **`docs/content-roadmap.md`**——
这是内容运营的主干文档，新增文章前先读它。

## 目录结构

```
.
├── index.html              # 单页壳：顶栏 / 搜索 / 底部 Tab
├── manifest.webmanifest    # PWA 清单（可添加到手机主屏）
├── assets/
│   ├── css/style.css       # 全部样式（含深色模式、安全区适配）
│   ├── js/app.js           # hash 路由 + 渲染 + 收藏 / 主题
│   ├── img/                # 攻略封面图库（16 张可复用 SVG）
│   └── icon.svg            # 站点图标
├── data/
│   ├── sites.js            # 站点清单与四大分类
│   ├── series.js           # 攻略系列目录（内容主干）
│   ├── articles.js         # 省小钱攻略（电商返利系列，20 篇）
│   ├── articles-earn-a.js  # 赚小钱：官方任务 / AI 众包 / 外卖众包（15 篇）
│   ├── articles-earn-b.js  # 赚小钱：日结兼职 / 内容创作 / APP 网赚（15 篇）
│   └── news.js             # 资讯条目
├── docs/
│   └── content-roadmap.md  # 内容主干文档：架构、选题池、写作规范、更新流程
└── tools/
    ├── gen-images.mjs      # 图库生成脚本
    └── validate-data.mjs   # 内容数据校验脚本
```

## 本地预览

直接用浏览器打开 `index.html` 即可。想用本地服务器：

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080
```

手机上预览：与电脑连同一个 Wi-Fi，访问 `http://<电脑局域网IP>:8080`。

## 修改内容

### 加一个站点

编辑 `data/sites.js`，在对应分类的 `sites` 数组里加一行：

```js
{ name: "站点名", url: "https://example.com", desc: "一句话说明", hot: true }
```

`hot: true` 表示同时出现在首页「推荐站点」。

### 加一条资讯

编辑 `data/news.js`：

```js
{
  title: "标题",
  source: "来源",
  date: "12-11",
  cat: "赚小钱",            // 必须是四大分类名之一
  url: "https://...",       // 点击跳转地址
  desc: "一两句摘要"
}
```

### 加一篇攻略文章

编辑对应数据文件（省小钱 → `data/articles.js`；赚小钱 → `articles-earn-a/b.js`）：

```js
{
  id: "唯一英文短名",        // 用于 URL：#/article/<id>
  cat: "省小钱",            // 必须是四大分类名之一
  series: "cashback",       // 系列 id（见 data/series.js）；省小钱默认 cashback
  cover: "assets/img/cover-shopping.svg",  // 复用图库里的封面
  date: "12-11",
  read: "3 分钟",
  tags: ["淘宝", "官方返利"],
  title: "标题（可带 emoji）",
  excerpt: "列表里显示的两句摘要",
  links: [{ name: "官方入口名", url: "https://..." }],  // 只给官方入口
  blocks: [
    { t: "p",    text: "段落" },
    { t: "h",    text: "小标题" },
    { t: "ul",   items: ["要点", "..."] },
    { t: "steps", items: ["步骤一", "步骤二"] },
    { t: "tip",  text: "小贴士" },
    { t: "warn", text: "避坑提醒" },
    { t: "quote", text: "结尾金句" }
  ]
}
```

封面图复用 `assets/img/` 下 16 张 SVG（shopping / food / travel / taxi / train /
pay / vip / coupon / cashback / grid / data / rider / job / gift / write / coin），
需要新主题时改 `tools/gen-images.mjs` 后运行 `node tools/gen-images.mjs`。

### 加一个新系列

1. 在 `data/series.js` 的 `catalog` 里加一项：`id`、`name`、`tagline`、`desc`、`color`；
2. 新文章的 `series` 字段写这个 id；
3. 在 `docs/content-roadmap.md` 的系列表里登记选题池。

### 提交前校验

```bash
node tools/validate-data.mjs   # 数据完整性：id 唯一、系列归属、封面存在、字段齐全
```

## 功能

- 底部四栏导航：首页 / 分类 / 资讯 / 我的
- 首页：愿景 + 四大分类卡片 + 推荐站点 + 省钱攻略 + 最新资讯
- 攻略模块：50 篇图文文章，攻略列表页按系列分组，系列有独立页
- 文章详情：封面、步骤编号、贴士 / 避坑高亮、文末官方入口、相关推荐
- 顶部分类横向筛选 + 实时搜索（站点、攻略、资讯一起搜）
- 站点卡片可收藏，收藏保存在浏览器 localStorage
- 深色 / 浅色 / 跟随系统三档外观
- iPhone 刘海与安全区适配，支持添加到主屏（PWA manifest）

## 部署

纯静态文件，可直接发布到任意静态托管（对象存储 + 静态网站、GitHub Pages 等）。
