/**
 * 盛世普 · 页面逻辑
 * 纯前端、零依赖：hash 路由 + 本地存储（主题 / 收藏）
 */
(function () {
  "use strict";

  var SITES = window.SITES_DATA || { categories: [] };
  var NEWS = window.NEWS_DATA || { items: [] };
  var SERIES = window.SERIES_DATA || { catalog: [] };
  // 合并全部文章数据文件；未写 series 字段的省小钱文章归入 cashback 系列
  var ARTICLES = (function () {
    var src = [window.ARTICLES_DATA, window.ARTICLES_EARN_A, window.ARTICLES_EARN_B,
      window.ARTICLES_BIG_EARN_A, window.ARTICLES_BIG_EARN_B,
      window.ARTICLES_SAVE_BIG_A, window.ARTICLES_SAVE_BIG_B];
    var out = [];
    src.forEach(function (s) {
      if (s && Array.isArray(s.articles)) out = out.concat(s.articles);
    });
    return { articles: out };
  })();
  var KEY_THEME = "jzhub.theme";
  var KEY_FAV = "jzhub.fav";

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    main: $("main"),
    chips: $("chips"),
    search: $("searchInput"),
    cancel: $("searchCancel"),
    tabbar: $("tabbar"),
    themeToggle: $("themeToggle"),
    topbar: $("topbar"),
    toast: $("toast")
  };

  var state = {
    route: "home",
    query: "",
    cat: "all",
    artId: null,
    seriesId: null,
    fav: readJSON(KEY_FAV, []),
    theme: localStorage.getItem(KEY_THEME) || "auto"
  };

  /* ---------------- 工具 ---------------- */

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      var val = raw ? JSON.parse(raw) : null;
      return Array.isArray(val) ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveFav() {
    try { localStorage.setItem(KEY_FAV, JSON.stringify(state.fav)); } catch (e) {}
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function allSites() {
    var out = [];
    SITES.categories.forEach(function (cat) {
      (cat.sites || []).forEach(function (site) {
        out.push({
          name: site.name,
          url: site.url,
          desc: site.desc || "",
          hot: !!site.hot,
          catId: cat.id,
          catName: cat.name,
          color: cat.color
        });
      });
    });
    return out;
  }

  function catById(id) {
    for (var i = 0; i < SITES.categories.length; i++) {
      if (SITES.categories[i].id === id) return SITES.categories[i];
    }
    return null;
  }

  function seriesById(id) {
    for (var i = 0; i < SERIES.catalog.length; i++) {
      if (SERIES.catalog[i].id === id) return SERIES.catalog[i];
    }
    return null;
  }

  function seriesOf(a) {
    if (a.series) return seriesById(a.series);
    return a.cat === "省小钱" ? seriesById("cashback") : null;
  }

  function articleById(id) {
    for (var i = 0; i < ARTICLES.articles.length; i++) {
      if (ARTICLES.articles[i].id === id) return ARTICLES.articles[i];
    }
    return null;
  }

  function articlesOf(catName) {
    return ARTICLES.articles.filter(function (a) { return a.cat === catName; });
  }

  function articlesInSeries(seriesId) {
    return ARTICLES.articles.filter(function (a) {
      var ser = seriesOf(a);
      return ser && ser.id === seriesId;
    });
  }

  // 由名称生成稳定的柔和底色，用作站点图标
  function hueOf(name) {
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
    return h;
  }

  function glyph(name) {
    return name.trim().charAt(0).toUpperCase();
  }

  function iconStyle(name) {
    var h = hueOf(name);
    return "background:hsl(" + h + " 78% 95%);color:hsl(" + h + " 62% 42%)";
  }

  function isFav(url) {
    return state.fav.indexOf(url) !== -1;
  }

  var toastTimer = null;
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.remove("is-show");
    }, 1600);
  }

  /* ---------------- 主题 ---------------- */

  function applyTheme() {
    var root = document.documentElement;
    if (state.theme === "auto") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", state.theme);
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    var dark = state.theme === "dark" ||
      (state.theme === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    if (meta) meta.setAttribute("content", dark ? "#0e1014" : "#f6f7f9");
    els.themeToggle.classList.toggle("is-on", dark);
  }

  function setTheme(mode) {
    state.theme = mode;
    try { localStorage.setItem(KEY_THEME, mode); } catch (e) {}
    applyTheme();
    if (state.route === "me") render();
  }

  /* ---------------- 搜索 ---------------- */

  function normalize(s) {
    return String(s || "").toLowerCase().replace(/\s+/g, "");
  }

  function searchSites(q) {
    var nq = normalize(q);
    if (!nq) return [];
    return allSites().filter(function (s) {
      return normalize(s.name + s.desc + s.catName).indexOf(nq) !== -1;
    });
  }

  function searchNews(q) {
    var nq = normalize(q);
    if (!nq) return [];
    return NEWS.items.filter(function (n) {
      return normalize(n.title + n.desc + n.source + n.cat).indexOf(nq) !== -1;
    });
  }

  function searchArticles(q) {
    var nq = normalize(q);
    if (!nq) return [];
    return ARTICLES.articles.filter(function (a) {
      var ser = seriesOf(a);
      return normalize(a.title + a.excerpt + a.cat + (ser ? ser.name : "") +
        (a.tags || []).join("")).indexOf(nq) !== -1;
    });
  }

  /* ---------------- 片段 ---------------- */

  function siteCard(site) {
    var on = isFav(site.url);
    return '' +
      '<div class="card">' +
        '<a class="card__main" href="' + esc(site.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="card__icon" style="' + iconStyle(site.name) + '">' + esc(glyph(site.name)) + '</span>' +
          '<span class="card__text">' +
            '<span class="card__name">' + esc(site.name) + '</span>' +
            '<span class="card__desc">' + esc(site.desc || site.catName) + '</span>' +
          '</span>' +
        '</a>' +
        '<button class="star' + (on ? " is-on" : "") + '" type="button" data-fav="' + esc(site.url) + '" ' +
          'aria-label="' + (on ? "取消收藏" : "收藏") + '" aria-pressed="' + (on ? "true" : "false") + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">' +
            '<path d="M12 4.2l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-3.9 5.6-.8z"></path>' +
          '</svg>' +
        '</button>' +
      '</div>';
  }

  function siteTile(site) {
    return '' +
      '<a class="tile" href="' + esc(site.url) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="tile__icon" style="' + iconStyle(site.name) + '">' + esc(glyph(site.name)) + '</span>' +
        '<span class="tile__name">' + esc(site.name) + '</span>' +
      '</a>';
  }

  function newsCard(item) {
    return '' +
      '<a class="news" href="' + esc(item.url || "#") + '" target="_blank" rel="noopener noreferrer">' +
        '<div class="news__meta">' +
          '<span class="news__cat">' + esc(item.cat) + '</span>' +
          '<span>' + esc(item.source) + '</span>' +
          '<span>·</span>' +
          '<span>' + esc(item.date) + '</span>' +
        '</div>' +
        '<h3 class="news__title">' + esc(item.title) + '</h3>' +
        '<p class="news__desc">' + esc(item.desc) + '</p>' +
      '</a>';
  }

  function articleCard(a) {
    var ser = seriesOf(a);
    return '' +
      '<a class="art" href="#/article/' + esc(a.id) + '">' +
        '<div class="art__cover"><img src="' + esc(a.cover) + '" alt="" loading="lazy"></div>' +
        '<div class="art__body">' +
          '<div class="art__meta">' +
            '<span class="news__cat">' + esc(a.cat) + '</span>' +
            '<span>' + esc(a.date) + '</span>' +
            '<span>·</span>' +
            '<span>' + esc(a.read || "") + '</span>' +
          '</div>' +
          '<h3 class="art__title">' + esc(a.title) + '</h3>' +
          '<p class="art__excerpt">' + esc(a.excerpt) + '</p>' +
          '<div class="art__tags">' + (ser
            ? '<span class="seriestag" style="color:' + esc(ser.color) + '">' + esc(ser.name) + '</span>'
            : "") + (a.tags || []).map(function (t) {
            return '<span>' + esc(t) + '</span>';
          }).join("") + '</div>' +
        '</div>' +
      '</a>';
  }

  function emptyBox(title, desc) {
    return '' +
      '<div class="empty">' +
        '<div class="empty__icon">🔍</div>' +
        '<div class="empty__title">' + esc(title) + '</div>' +
        '<div class="empty__desc">' + esc(desc) + '</div>' +
      '</div>';
  }

  function sectionHead(title, moreHref, moreText, color) {
    var dotStyle = color ? ' style="background:' + esc(color) + '"' : "";
    return '' +
      '<div class="section__head">' +
        '<h2 class="section__title"><span class="dot"' + dotStyle + '></span>' + esc(title) + '</h2>' +
        (moreHref ? '<a class="section__more" href="' + moreHref + '">' + esc(moreText || "全部") + ' ›</a>' : "") +
      '</div>';
  }

  function visionBlock() {
    if (!SITES.vision) return "";
    return '' +
      '<div class="vision">' +
        '<div class="vision__label">我们的愿景</div>' +
        '<p class="vision__text">' + esc(SITES.vision) + '</p>' +
      '</div>';
  }

  // 四大分类的入口卡片：名称 + 定位 + 站点数
  function catCards() {
    return '<div class="catgrid">' + SITES.categories.map(function (c) {
      return '' +
        '<a class="catcard" href="#/cats/' + esc(c.id) + '" style="--cat-color:' + esc(c.color || "#2b6ef5") + '">' +
          '<span class="catcard__bar"></span>' +
          '<span class="catcard__name">' + esc(c.name) + '</span>' +
          '<span class="catcard__tag">' + esc(c.tagline || "") + '</span>' +
          '<span class="catcard__desc">' + esc(c.desc || "") + '</span>' +
          '<span class="catcard__meta">' + (c.sites || []).length + ' 个站点 ›</span>' +
        '</a>';
    }).join("") + '</div>';
  }

  /* ---------------- 视图 ---------------- */

  function renderHome() {
    var q = state.query;
    if (q) return renderSearch(q);

    var sites = allSites();
    var hot = sites.filter(function (s) { return s.hot; }).slice(0, 8);
    var latest = (NEWS.items || []).slice(0, 3);
    var featured = (ARTICLES.articles || []).slice(0, 2);
    var html = "";

    html += visionBlock();

    html += '<section class="section">' +
      sectionHead("四大分类") +
      catCards() +
    '</section>';

    if (hot.length) {
      html += '<section class="section">' +
        sectionHead("推荐站点") +
        '<div class="tiles">' + hot.map(siteTile).join("") + '</div>' +
      '</section>';
    }

    if (featured.length) {
      html += '<section class="section">' +
        sectionHead("省钱攻略", "#/articles", "全部") +
        '<div class="art-list">' + featured.map(articleCard).join("") + '</div>' +
      '</section>';
    }

    if (latest.length) {
      html += '<section class="section">' +
        sectionHead("最新资讯", "#/news", "更多") +
        '<div class="news-list">' + latest.map(newsCard).join("") + '</div>' +
      '</section>';
    }

    return html;
  }

  function renderSearch(q) {
    var sites = searchSites(q);
    var news = searchNews(q).slice(0, 5);
    var arts = searchArticles(q).slice(0, 5);
    var html = "";

    html += '<section class="section">' +
      sectionHead('站点 · ' + sites.length) +
      (sites.length
        ? '<div class="list">' + sites.map(siteCard).join("") + '</div>'
        : emptyBox("没有匹配的站点", "换个关键词，或到「分类」里浏览全部站点。")) +
    '</section>';

    if (arts.length) {
      html += '<section class="section">' +
        sectionHead('攻略 · ' + arts.length) +
        '<div class="art-list">' + arts.map(articleCard).join("") + '</div>' +
      '</section>';
    }

    if (news.length) {
      html += '<section class="section">' +
        sectionHead('资讯 · ' + news.length) +
        '<div class="news-list">' + news.map(newsCard).join("") + '</div>' +
      '</section>';
    }

    return html;
  }

  function renderCats() {
    var cat = state.cat === "all" ? null : catById(state.cat);
    var html = "";

    if (cat) {
      var sites = (cat.sites || []).map(function (s) {
        return siteCard({ name: s.name, url: s.url, desc: s.desc || "", catName: cat.name });
      }).join("");
      html = '' +
        '<div class="cathead" style="--cat-color:' + esc(cat.color || "#2b6ef5") + '">' +
          '<div class="cathead__tag">' + esc(cat.tagline || "") + '</div>' +
          '<h2 class="cathead__name">' + esc(cat.name) + '</h2>' +
          '<p class="cathead__desc">' + esc(cat.desc || "") + '</p>' +
        '</div>' +
        '<section class="section">' +
          sectionHead('收录站点 · ' + (cat.sites || []).length) +
          '<div class="list">' + sites + '</div>' +
        '</section>';
      var arts = articlesOf(cat.name);
      if (arts.length) {
        html += '<section class="section">' +
          sectionHead('省钱攻略 · ' + arts.length) +
          '<div class="art-list">' + arts.map(articleCard).join("") + '</div>' +
        '</section>';
      }
    } else {
      html = '<section class="section">' +
        sectionHead("四大分类") +
        catCards() +
      '</section>';

      SITES.categories.forEach(function (c) {
        html += '<section class="section">' +
          sectionHead(c.name + ' · ' + (c.sites || []).length, "#/cats/" + c.id) +
          '<div class="list">' + (c.sites || []).slice(0, 4).map(function (s) {
            return siteCard({ name: s.name, url: s.url, desc: s.desc || "", catName: c.name });
          }).join("") + '</div>' +
        '</section>';
      });
    }
    return html;
  }

  function renderNews() {
    var items = sortedNews(NEWS.items).filter(function (n) {
      return state.cat === "all" || n.cat === catNameOf(state.cat);
    });
    var notice = NEWS.notice
      ? '<div class="notice"><span>ⓘ</span><span>' + esc(NEWS.notice) + '</span></div>'
      : "";
    return '<section class="section">' +
      sectionHead('资讯 · ' + items.length + ' 条') +
      notice +
      (items.length
        ? '<div class="news-list">' + items.map(newsCard).join("") + '</div>'
        : emptyBox("这个分类还没有资讯", "换个分类看看，或选择「全部」。")) +
    '</section>';
  }

  function catNameOf(id) {
    var c = catById(id);
    return c ? c.name : "";
  }

  function renderMe() {
    var sites = allSites();
    var favCount = state.fav.length;
    var themeOpts = [["auto", "跟随系统"], ["light", "浅色"], ["dark", "深色"]];
    var seg = themeOpts.map(function (o) {
      return '<button type="button" data-theme-set="' + o[0] + '"' +
        (state.theme === o[0] ? ' class="is-active"' : "") + '>' + o[1] + '</button>';
    }).join("");

    return '' +
      '<div class="profile">' +
        '<div class="profile__avatar">盛</div>' +
        '<div>' +
          '<div class="profile__name">' + esc((SITES.site && SITES.site.name) || "盛世普") + '</div>' +
          '<div class="profile__sub">' + esc(SITES.vision || "移动端资讯与导航门户") + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="stats">' +
        '<div class="stat"><div class="stat__num">' + sites.length + '</div><div class="stat__label">站点</div></div>' +
        '<div class="stat"><div class="stat__num">' + ARTICLES.articles.length + '</div><div class="stat__label">攻略</div></div>' +
        '<div class="stat"><div class="stat__num">' + favCount + '</div><div class="stat__label">收藏</div></div>' +
      '</div>' +

      '<section class="section">' +
        '<div class="group">' +
          '<div class="row"><span class="row__label">外观</span>' +
            '<span class="segment">' + seg + '</span></div>' +
          '<button class="row" type="button" data-action="clear-fav">' +
            '<span class="row__label">清空收藏</span>' +
            '<span class="row__value">' + favCount + ' 项</span></button>' +
        '</div>' +
      '</section>' +

      '<section class="section">' +
        sectionHead("内容管理") +
        '<div class="group">' +
          '<button class="row" type="button" data-action="edit-sites">' +
            '<span class="row__label">添加 / 修改站点</span><span class="row__value">data/sites.js</span></button>' +
          '<button class="row" type="button" data-action="edit-articles">' +
            '<span class="row__label">添加 / 修改攻略</span><span class="row__value">data/articles.js</span></button>' +
          '<button class="row" type="button" data-action="edit-news">' +
            '<span class="row__label">添加 / 修改资讯</span><span class="row__value">data/news.js</span></button>' +
          '<div class="row"><span class="row__label">数据更新</span>' +
            '<span class="row__value">' + esc(SITES.updatedAt || "—") + '</span></div>' +
        '</div>' +
      '</section>' +

      '<section class="section">' +
        '<div class="group">' +
          '<div class="row"><span class="row__label">收藏数据</span>' +
            '<span class="row__value">仅保存在本机浏览器</span></div>' +
        '</div>' +
      '</section>';
  }

  /* ---------------- 攻略 ---------------- */

  function blockHTML(b) {
    if (b.t === "h") return '<h3>' + esc(b.text) + '</h3>';
    if (b.t === "p") return '<p>' + esc(b.text) + '</p>';
    if (b.t === "ul") return '<ul>' + (b.items || []).map(function (x) {
      return '<li>' + esc(x) + '</li>';
    }).join("") + '</ul>';
    if (b.t === "steps") return '<div class="steps">' + (b.items || []).map(function (x, i) {
      return '<div class="step"><span class="step__no">' + (i + 1) + '</span><span class="step__text">' + esc(x) + '</span></div>';
    }).join("") + '</div>';
    if (b.t === "tip") return '<div class="atip">💡 ' + esc(b.text) + '</div>';
    if (b.t === "warn") return '<div class="awarn">⚠️ ' + esc(b.text) + '</div>';
    if (b.t === "quote") return '<div class="aquote">' + esc(b.text) + '</div>';
    return "";
  }

  function renderArticles() {
    var items = ARTICLES.articles.filter(function (a) {
      return state.cat === "all" || a.cat === catNameOf(state.cat);
    });
    var head = '攻略 · ' + items.length +
      (state.cat === "all" ? "" : ' · ' + (catNameOf(state.cat) || ""));
    var html = '<section class="section">' + sectionHead(head) + '</section>';
    if (!items.length) {
      return html + emptyBox("这个分类还没有攻略", "稍后再来看看，或先逛逛分类页的站点。");
    }
    // 按系列分组（主干结构），系列内按数据文件顺序排列
    SERIES.catalog.forEach(function (s) {
      var list = items.filter(function (a) {
        var ser = seriesOf(a);
        return ser && ser.id === s.id;
      });
      if (!list.length) return;
      html += '<section class="section">' +
        sectionHead(s.name + ' · ' + list.length, "#/series/" + s.id, "系列页", s.color) +
        '<div class="art-list">' + list.map(articleCard).join("") + '</div>' +
      '</section>';
    });
    var misc = items.filter(function (a) { return !seriesOf(a); });
    if (misc.length) {
      html += '<section class="section">' +
        sectionHead('其他攻略 · ' + misc.length) +
        '<div class="art-list">' + misc.map(articleCard).join("") + '</div>' +
      '</section>';
    }
    return html;
  }

  function renderSeries() {
    var s = state.seriesId ? seriesById(state.seriesId) : null;
    if (!s) return renderArticles();
    var list = articlesInSeries(s.id);
    return '' +
      '<div class="cathead" style="--cat-color:' + esc(s.color || "#2b6ef5") + '">' +
        '<div class="cathead__tag">' + esc(s.tagline || "系列") + '</div>' +
        '<h2 class="cathead__name">' + esc(s.name) + '</h2>' +
        '<p class="cathead__desc">' + esc(s.desc || "") + '</p>' +
      '</div>' +
      '<section class="section">' +
        sectionHead('系列文章 · ' + list.length) +
        (list.length
          ? '<div class="art-list">' + list.map(articleCard).join("") + '</div>'
          : emptyBox("这个系列还没有文章", "回攻略列表看看其他系列。")) +
      '</section>';
  }

  function renderArticle() {
    var a = state.artId ? articleById(state.artId) : null;
    if (!a) return renderArticles();

    var pool = ARTICLES.articles.filter(function (x) { return x.id !== a.id; });
    var same = pool.filter(function (x) { return x.cat === a.cat; });
    var others = same.concat(pool.filter(function (x) { return x.cat !== a.cat; })).slice(0, 3);

    return '' +
      '<div class="artpage">' +
        '<a class="artpage__back" href="#/articles">‹ 返回攻略列表</a>' +
        '<div class="artcover"><img src="' + esc(a.cover) + '" alt=""></div>' +
        '<h1 class="arttitle">' + esc(a.title) + '</h1>' +
        '<div class="artmeta">' +
          '<span class="news__cat">' + esc(a.cat) + '</span>' +
          '<span>' + esc(a.date) + '</span>' +
          '<span>·</span>' +
          '<span>' + esc(a.read || "") + '</span>' +
        '</div>' +
        '<div class="art__tags">' + (a.tags || []).map(function (t) {
          return '<span>' + esc(t) + '</span>';
        }).join("") + '</div>' +
        (function () {
          var ser = seriesOf(a);
          return ser ? '<a class="serlink" href="#/series/' + esc(ser.id) +
            '" style="color:' + esc(ser.color) + '">所属系列：' + esc(ser.name) + ' ›</a>' : "";
        })() +
        '<div class="abody">' + a.blocks.map(blockHTML).join("") + '</div>' +
        shareHTML(a) +
        (a.links && a.links.length
          ? '<section class="section">' +
            sectionHead("官方入口") +
            '<div class="alinks">' + a.links.map(function (l) {
              return '<a class="alink" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' +
                '<span>' + esc(l.name) + '</span><span class="arr">前往 ›</span></a>';
            }).join("") + '</div>' +
          '</section>'
          : "") +
        (others.length
          ? '<section class="section">' +
            sectionHead("继续读") +
            '<div class="art-list">' + others.map(articleCard).join("") + '</div>' +
          '</section>'
          : "") +
      '</div>';
  }

  // 分享条：链接用静态页永久地址（对爬虫与 IM 卡片最友好）
  function articlePerm(a) {
    var domain = SITES.site && SITES.site.domain;
    if (domain) return "https://" + domain + "/a/" + a.id + ".html";
    return location.origin + location.pathname + "#/article/" + a.id;
  }

  function shareHTML(a) {
    return '' +
      '<section class="section">' +
        '<div class="share" data-share-root' +
          ' data-share-url="' + esc(articlePerm(a)) + '"' +
          ' data-share-title="' + esc(a.title) + '"' +
          ' data-share-desc="' + esc(a.excerpt) + '">' +
          '<span class="share__label">分享</span>' +
          '<button type="button" class="share__btn s-wx" data-share="native">微信</button>' +
          '<button type="button" class="share__btn s-xhs" data-share="xhs">小红书</button>' +
          '<button type="button" class="share__btn s-wb" data-share="weibo">微博</button>' +
          '<button type="button" class="share__btn s-qq" data-share="qzone">QQ空间</button>' +
          '<button type="button" class="share__btn s-cp" data-share="copy">复制链接</button>' +
        '</div>' +
      '</section>';
  }

  /* ---------------- 顶栏分类条 ---------------- */

  function renderChips() {
    var show = state.route === "home" || state.route === "cats" ||
      state.route === "news" || state.route === "articles" || state.route === "series";
    if (!show) {
      els.chips.hidden = true;
      return;
    }
    els.chips.hidden = false;

    var list = [{ id: "all", name: "全部" }].concat(SITES.categories.map(function (c) {
      return { id: c.id, name: c.name };
    }));

    var active = state.cat;

    els.chips.innerHTML = list.map(function (c) {
      return '<button class="chip' + (active === c.id ? " is-active" : "") + '" type="button" ' +
        'data-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>';
    }).join("");
  }

  /* ---------------- 路由 ---------------- */

  function parseHash() {
    state.seriesId = null;
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    var route = parts[0] || "home";
    if (["home", "cats", "news", "me", "articles", "article"].indexOf(route) === -1) route = "home";
    state.route = route;
    if (route === "cats") {
      state.cat = parts[1] && catById(parts[1]) ? parts[1] : "all";
    } else if (route === "news") {
      state.cat = parts[1] && catById(parts[1]) ? parts[1] : "all";
    } else if (route === "articles") {
      state.artId = null;
      state.cat = parts[1] && catById(parts[1]) ? parts[1] : "all";
    } else if (route === "series") {
      state.cat = "all";
      state.seriesId = parts[1] && seriesById(parts[1]) ? parts[1] : null;
      if (!state.seriesId) state.route = "articles";
    } else if (route === "article") {
      state.artId = parts[1] || null;
      if (!articleById(state.artId)) {
        state.artId = null;
        state.route = "articles";
      }
    } else if (route === "home") {
      state.artId = null;
      state.cat = "all";
    }
  }

  function render() {
    var html = "";
    if (state.route === "home") html = renderHome();
    else if (state.route === "cats") html = renderCats();
    else if (state.route === "news") html = renderNews();
    else if (state.route === "articles") html = renderArticles();
    else if (state.route === "series") html = renderSeries();
    else if (state.route === "article") html = renderArticle();
    else html = renderMe();

    els.main.innerHTML = html;
    renderChips();

    var routeForTab = state.route;
    if (routeForTab === "article" || routeForTab === "articles" || routeForTab === "series") {
      routeForTab = "cats"; // 攻略内容归在「分类」语境下
    }
    Array.prototype.forEach.call(els.tabbar.querySelectorAll(".tab"), function (tab) {
      tab.classList.toggle("is-active", tab.dataset.tab === routeForTab);
    });

    els.search.value = state.query;
    els.cancel.hidden = !state.query;
    window.scrollTo(0, 0);
  }

  /* ---------------- 交互 ---------------- */

  function navigate(path) {
    if (location.hash === "#" + path) render();
    else location.hash = path;
  }

  window.addEventListener("hashchange", function () {
    parseHash();
    render();
  });

  els.search.addEventListener("input", function (e) {
    state.query = e.target.value.trim();
    els.cancel.hidden = !state.query;
    if (state.route !== "home" && state.query) {
      state.route = "home";
      state.cat = "all";
      state.artId = null;
      history.replaceState(null, "", "#/home");
      Array.prototype.forEach.call(els.tabbar.querySelectorAll(".tab"), function (tab) {
        tab.classList.toggle("is-active", tab.dataset.tab === "home");
      });
    }
    els.main.innerHTML = state.query ? renderSearch(state.query) : renderHome();
    renderChips();
  });

  els.cancel.addEventListener("click", function () {
    state.query = "";
    els.search.value = "";
    els.cancel.hidden = true;
    els.main.innerHTML = renderHome();
    els.search.blur();
  });

  els.chips.addEventListener("click", function (e) {
    var btn = e.target.closest(".chip");
    if (!btn) return;
    var id = btn.dataset.cat;
    state.cat = id;
    if (state.route === "home") {
      if (id === "all") render();
      else navigate("/cats/" + id);
      return;
    }
    if (state.route === "articles") {
      history.replaceState(null, "", id === "all" ? "#/articles" : "#/articles/" + id);
    }
    if (state.route === "series") {
      navigate(id === "all" ? "/articles" : "/articles/" + id);
      return;
    }
    render();
  });

  els.main.addEventListener("click", function (e) {
    var star = e.target.closest("[data-fav]");
    if (star) {
      e.preventDefault();
      var url = star.dataset.fav;
      var idx = state.fav.indexOf(url);
      if (idx === -1) {
        state.fav.push(url);
        toast("已收藏");
      } else {
        state.fav.splice(idx, 1);
        toast("已取消收藏");
      }
      saveFav();
      star.classList.toggle("is-on", idx === -1);
      star.setAttribute("aria-pressed", idx === -1 ? "true" : "false");
      star.setAttribute("aria-label", idx === -1 ? "取消收藏" : "收藏");
      if (state.route === "me") render();
      return;
    }

    var themeBtn = e.target.closest("[data-theme-set]");
    if (themeBtn) {
      setTheme(themeBtn.dataset.themeSet);
      toast("外观：" + themeBtn.textContent);
      return;
    }

    var action = e.target.closest("[data-action]");
    if (action) {
      var kind = action.dataset.action;
      if (kind === "clear-fav") {
        if (!state.fav.length) return toast("还没有收藏");
        state.fav = [];
        saveFav();
        render();
        toast("已清空收藏");
      } else if (kind === "edit-sites") {
        toast("编辑 data/sites.js 后刷新页面");
      } else if (kind === "edit-articles") {
        toast("编辑 data/articles.js 后刷新页面");
      } else if (kind === "edit-news") {
        toast("编辑 data/news.js 后刷新页面");
      }
    }
  });

  els.themeToggle.addEventListener("click", function () {
    var dark = document.documentElement.getAttribute("data-theme");
    if (!dark) {
      dark = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    setTheme(dark === "dark" ? "light" : "dark");
  });

  window.addEventListener("scroll", function () {
    els.topbar.classList.toggle("is-scrolled", window.scrollY > 4);
  }, { passive: true });

  /* ---------------- 启动 ---------------- */

  if (!location.hash) history.replaceState(null, "", "#/home");
  var seoBlock = document.getElementById("seo-content");
  if (seoBlock && seoBlock.parentNode) seoBlock.parentNode.removeChild(seoBlock);
  // ICP 备案号统一由 data/sites.js 的 site.icp 提供，页脚只此一处来源
  var icpLink = document.getElementById("icpLink");
  if (icpLink && SITES.site && SITES.site.icp) icpLink.textContent = SITES.site.icp;
  applyTheme();
  parseHash();
  render();
})();