# 集站 Hub

> 消除信息差，让每个人都能过上更有品质的生活。

移动端优先的资讯与导航门户，纯静态站点（HTML + CSS + 原生 JS），无构建步骤、无外部依赖。

## 四大分类

| 分类 | 定位 | 内容 |
| --- | --- | --- |
| **赚小钱** | 副业 · 零散收入 | 接单平台、出闲置、内容变现，先跑通一次完整收入闭环 |
| **省小钱** | 返利 · 比价 · 优惠 | 购物返利、外卖红包、酒店比价、历史价格查询 |
| **赚大钱** | 长期理财 · 自我增值 | 指数定投、资产配置、技能与通识课程 |
| **省大钱** | 保险 · 风险兜底 | 重疾险、医疗险、医保查询与投保避坑 |

## 目录结构

```
.
├── index.html              # 单页壳：顶栏 / 搜索 / 底部 Tab
├── manifest.webmanifest    # PWA 清单（可添加到手机主屏）
├── assets/
│   ├── css/style.css       # 全部样式（含深色模式、安全区适配）
│   ├── js/app.js           # hash 路由 + 渲染 + 收藏 / 主题
│   └── icon.svg            # 站点图标
└── data/
    ├── sites.js            # 站点清单与四大分类 ← 日常主要改这个
    ├── articles.js         # 省小钱攻略文章（图文详情页）
    └── news.js             # 资讯条目
```

```
assets/img/               # 攻略封面图库（10 张可复用 SVG）
tools/gen-images.mjs      # 图库生成脚本：node tools/gen-images.mjs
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

编辑 `data/articles.js`，在 `articles` 数组里加一条：

```js
{
  id: "唯一英文短名",        // 用于 URL：#/article/<id>
  cat: "省小钱",            // 目前攻略集中在省小钱，其他分类可扩展
  cover: "assets/img/cover-shopping.svg",  // 复用图库里的封面
  date: "12-11",
  read: "3 分钟",
  tags: ["淘宝", "官方返利"],
  title: "标题（可带 emoji）",
  excerpt: "列表里显示的两句摘要",
  links: [{ name: "官方入口名", url: "https://..." }],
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

封面图直接复用 `assets/img/` 下已有的 10 张 SVG（shopping / food / travel /
taxi / train / pay / vip / coupon / cashback / grid），改图只需运行
`node tools/gen-images.mjs` 重新生成。

### 改分类

在 `data/sites.js` 的 `categories` 里调整。每项包含：

- `id` 用于 URL（`#/cats/<id>`，如 `earn-small`）
- `name` 分类名（顶部筛选条与资讯分类都用它）
- `tagline` 一句话定位，显示在分类卡片上
- `desc` 2-3 句说明，显示在分类页头
- `color` 主题色，用于左侧色条与标签
- `sites` 站点数组

### 改愿景

首页顶部那句愿景来自 `data/sites.js` 的 `vision` 字段，改它即可。

## 功能

- 底部四栏导航：首页 / 分类 / 资讯 / 我的
- 首页：愿景 + 四大分类卡片 + 推荐站点 + 最新资讯
- 攻略模块：图文文章列表 + 详情页（小红书/公众号风格），可在分类页与搜索中命中
- 顶部分类横向筛选 + 实时搜索（站点与资讯一起搜）
- 站点卡片可收藏，收藏保存在浏览器 localStorage
- 深色 / 浅色 / 跟随系统三档外观
- iPhone 刘海与��全区适配，支持添加到主屏（PWA manifest）

## 部署

纯静态文件，可直接发布到任意静态托管（对象存储 + 静态网站、GitHub Pages 等）。