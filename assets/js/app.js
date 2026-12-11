/**
 * 集站 Hub · 页面逻辑
 * 纯前端、零依赖：hash 路由 + 本地存储（主题 / 收藏）
 */
(function () {
  "use strict";

  var SITES = window.SITES_DATA || { categories: [] };
  var NEWS = window.NEWS_DATA || { items: [] };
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

  function emptyBox(title, desc) {
    return '' +
      '<div class="empty">' +
        '<div class="empty__icon">🔍</div>' +
        '<div class="empty__title">' + esc(title) + '</div>' +
        '<div class="empty__desc">' + esc(desc) + '</div>' +
      '</div>';
  }

  function sectionHead(title, moreHref, moreText) {
    return '' +
      '<div class="section__head">' +
        '<h2 class="section__title"><span class="dot"></span>' + esc(title) + '</h2>' +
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
    var html = "";

    html += '<section class="section">' +
      sectionHead('站点 · ' + sites.length) +
      (sites.length
        ? '<div class="list">' + sites.map(siteCard).join("") + '</div>'
        : emptyBox("没有匹配的站点", "换个关键词，或到「分类」里浏览全部站点。")) +
    '</section>';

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
    var items = NEWS.items.filter(function (n) {
      return state.cat === "all" || n.cat === catNameOf(state.cat);
    });
    var notice = NEWS.notice
      ? '<div class="notice"><span>ⓘ</span><span>' + esc(NEWS.notice) + '</span></div>'
      : "";
    return '<section class="section">' +
      notice +
      (items.length
        ? '<div class="news-list">' + items.map(newsCard).join("") + '</div>'
        : emptyBox("这个分类还没有资讯", "到「我的 → 内容管理」里看看怎么添加。")) +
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
        '<div class="profile__avatar">集</div>' +
        '<div>' +
          '<div class="profile__name">集站 Hub</div>' +
          '<div class="profile__sub">' + esc(SITES.vision || "移动端资讯与导航门户") + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="stats">' +
        '<div class="stat"><div class="stat__num">' + sites.length + '</div><div class="stat__label">站点</div></div>' +
        '<div class="stat"><div class="stat__num">' + SITES.categories.length + '</div><div class="stat__label">分类</div></div>' +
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

  /* ---------------- 顶栏分类条 ---------------- */

  function renderChips() {
    var show = state.route === "home" || state.route === "cats" || state.route === "news";
    if (!show) {
      els.chips.hidden = true;
      return;
    }
    els.chips.hidden = false;

    var list = [{ id: "all", name: "全部" }].concat(SITES.categories.map(function (c) {
      return { id: c.id, name: c.name };
    }));

    var active = state.cat;
    // 资讯页按资讯自身的分类过滤，没有 id 对应时回落到 all
    if (state.route === "news") active = state.cat;

    els.chips.innerHTML = list.map(function (c) {
      return '<button class="chip' + (active === c.id ? " is-active" : "") + '" type="button" ' +
        'data-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>';
    }).join("");
  }

  /* ---------------- 路由 ---------------- */

  function parseHash() {
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    var route = parts[0] || "home";
    if (["home", "cats", "news", "me"].indexOf(route) === -1) route = "home";
    state.route = route;
    if (route === "cats") {
      state.cat = parts[1] && catById(parts[1]) ? parts[1] : "all";
    } else if (route === "news") {
      state.cat = parts[1] && catById(parts[1]) ? parts[1] : "all";
    } else if (route === "home") {
      state.cat = "all";
    }
  }

  function render() {
    var html = "";
    if (state.route === "home") html = renderHome();
    else if (state.route === "cats") html = renderCats();
    else if (state.route === "news") html = renderNews();
    else html = renderMe();

    els.main.innerHTML = html;
    renderChips();

    Array.prototype.forEach.call(els.tabbar.querySelectorAll(".tab"), function (tab) {
      tab.classList.toggle("is-active", tab.dataset.tab === state.route);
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
  applyTheme();
  parseHash();
  render();
})();