# 集站 Hub

移动端优先的资讯与导航门户，纯静态站点（HTML + CSS + 原生 JS），无构建步骤、无外部依赖。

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
    ├── sites.js            # 站点清单 ← 日常主要改这个
    └── news.js             # 资讯条目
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
{ name: "站点名", url: "https://example.com", desc: "一句话简介", hot: true }
```

`hot: true` 表示同时出现在首页「推荐站点」。

### 加一条资讯

编辑 `data/news.js`：

```js
{
  title: "标题",
  source: "来源",
  date: "12-11",
  cat: "工具 / 效率",       // 必须是已有分类名之一
  url: "https://...",       // 点击跳转地址
  desc: "一两句摘要"
}
```

### 改导航分类

在 `data/sites.js` 的 `categories` 里增删分组，`id` 用于 URL（`#/cats/<id>`），
`name` 会显示在顶部分类条和资讯分类里。改完刷新页面即可。

## 功能

- 底部四栏导航：首页 / 分类 / 资讯 / 我的
- 顶部分类横向筛选 + 实时搜索（站点与资讯一起搜）
- 站点卡片可收藏，收藏保存在浏览器 localStorage
- 深色 / 浅色 / 跟随系统三档外观
- iPhone 刘海与安全区适配，支持添加到主屏（PWA manifest）

## 部署

纯静态文件，可直接发布到任意静态托管（对象存储 + 静态网站、GitHub Pages 等）。