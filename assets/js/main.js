/* 寻灵镇站点交互：配置注入、复制、弹窗、星空背景 */
(function () {
  "use strict";

  const cfg = window.SERVER_CONFIG || {};
  const ANNOUNCEMENT_KEY = "xlz_announcements_v1";
  const GALLERY_KEY = "xlz_gallery_v1";
  const GALLERY_PALETTES = ["emerald", "autumn", "snow", "cherry"];
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let toastTimer = null;
  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[ch]));
  }

  function copyText(text, okMsg) {
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? okMsg : "复制失败，请手动选择：" + text);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => toast(okMsg)).catch(fallback);
    } else {
      fallback();
    }
  }

  function applyConfig() {
    $$("[data-cfg]").forEach((el) => {
      const key = el.getAttribute("data-cfg");
      if (key === "qq") el.textContent = cfg.qqGroup || "群号待填写";
      else if (cfg[key] !== undefined) el.textContent = cfg[key];
    });

    // 已稳定运行天数
    let days = 0;
    if (cfg.launchDate) {
      const start = new Date(cfg.launchDate + "T00:00:00");
      days = Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000));
    }
    $$("[data-cfg='uptimeDays']").forEach((el) => { el.textContent = String(days); });

    // 状态演示数据
    if (cfg.demo) {
      $$("[data-cfg='online']").forEach((el) => { el.textContent = String(cfg.demo.online); });
      $$("[data-cfg='max']").forEach((el) => { el.textContent = String(cfg.demo.max); });
      $$("[data-cfg='registered']").forEach((el) => { el.textContent = String(cfg.demo.registered); });
      $$("[data-cfg='blocks']").forEach((el) => { el.textContent = String(cfg.demo.blocks); });
    }
    $("#status-dot") && $("#status-dot").classList.add("is-online");
    const yearEl = $("#year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    document.title = (cfg.name || "寻灵镇") + " " + (cfg.nameEn || "XLZ寻灵镇") +
      " · Minecraft 服务器";

    document.documentElement.style.setProperty("--seed", "1");
  }

  function initCopyButtons() {
    $$("[data-copy='qq']").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (btn.tagName === "A") e.preventDefault();
        copyText(String(cfg.qqGroup || ""), "已复制 QQ 群号：" + cfg.qqGroup);
      });
    });
    const qq = $("#qq-link");
    if (qq) {
      if (cfg.qqLink) {
        qq.href = cfg.qqLink;
        qq.target = "_blank";
        qq.rel = "noopener";
      } else {
        qq.addEventListener("click", (e) => {
          e.preventDefault();
          copyText(String(cfg.qqGroup || ""), "已复制 QQ 群号：" + cfg.qqGroup);
        });
      }
    }
  }

  function formatNewsDate(value) {
    const m = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? m[1] + "." + m[2] + "." + m[3] : String(value || "");
  }

  function renderNewsBody(text) {
    const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    let list = null;
    const closeList = () => {
      if (list) {
        out.push("<ul>" + list.join("") + "</ul>");
        list = null;
      }
    };

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        closeList();
        return;
      }
      if (trimmed.startsWith("- ")) {
        if (!list) list = [];
        list.push("<li>" + escapeHtml(trimmed.slice(2).trim()) + "</li>");
        return;
      }
      closeList();
      if (trimmed.startsWith("## ")) {
        out.push("<h4>" + escapeHtml(trimmed.slice(3).trim()) + "</h4>");
      } else {
        out.push("<p>" + escapeHtml(trimmed) + "</p>");
      }
    });
    closeList();
    return out.join("");
  }

  function readAnnouncementData() {
    const fallback = window.ANNOUNCEMENT_DATA && typeof window.ANNOUNCEMENT_DATA === "object"
      ? window.ANNOUNCEMENT_DATA
      : {};
    let local = null;
    try {
      const raw = localStorage.getItem(ANNOUNCEMENT_KEY);
      if (raw) local = JSON.parse(raw);
    } catch (e) {
      local = null;
    }
    const source = local && typeof local === "object" ? local : fallback;
    const bannerSource = source.banner && typeof source.banner === "object"
      ? source.banner
      : (fallback.banner || {});
    const newsSource = Array.isArray(source.news)
      ? source.news
      : (Array.isArray(fallback.news) ? fallback.news : []);
    return { banner: bannerSource, news: newsSource };
  }

  function initAnnouncements() {
    const data = readAnnouncementData();
    const banner = $("#site-announce");
    if (banner) {
      const b = data.banner || {};
      const visible = b.enabled !== false && Boolean(b.prefix || b.text);
      banner.hidden = !visible;
      if (visible) {
        const prefix = $("#announce-prefix");
        const text = $("#announce-text");
        const extra = $("#announce-extra");
        if (prefix) prefix.textContent = b.prefix || "";
        if (text) text.textContent = b.text || "";
        if (extra) {
          extra.textContent = b.extra || "";
          extra.hidden = !b.extra;
        }
      }
    }

    const grid = $("#news-grid");
    if (!grid) return;
    const items = data.news
      .filter((item) => item && typeof item === "object" && contentText(item.title))
      .slice()
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return String(b.date || "").localeCompare(String(a.date || ""));
      });

    if (!items.length) {
      grid.innerHTML = "<div class=\"news-empty\">暂时还没有公告，过一阵再来看看吧。</div>";
      return;
    }

    grid.innerHTML = items.map((item, index) => {
      const delay = index === 1 ? " d1" : (index === 2 ? " d2" : "");
      const body = renderNewsBody(item.body || item.excerpt || "");
      return "<article class=\"news-card reveal" + delay + "\">" +
        "<div class=\"news-meta\">" +
          "<div class=\"news-meta-left\">" +
            (item.pinned ? "<span class=\"news-pin\">置顶</span>" : "") +
            "<span class=\"news-tag\">" + escapeHtml(item.tag || "公告") + "</span>" +
          "</div>" +
          "<span class=\"news-date\">" + escapeHtml(formatNewsDate(item.date)) + "</span>" +
        "</div>" +
        "<h3 class=\"news-title\">" + escapeHtml(item.title) + "</h3>" +
        "<p class=\"news-excerpt\">" + escapeHtml(item.excerpt || "") + "</p>" +
        "<button class=\"news-read\" type=\"button\" data-news-read>阅读全文 →</button>" +
        "<div class=\"news-full\">" + body + "</div>" +
      "</article>";
    }).join("");
  }

  function contentText(value) {
    return String(value == null ? "" : value).trim();
  }

  function readGalleryData() {
    const fallback = window.GALLERY_DATA && typeof window.GALLERY_DATA === "object"
      ? window.GALLERY_DATA
      : {};
    let local = null;
    try {
      const raw = localStorage.getItem(GALLERY_KEY);
      if (raw) local = JSON.parse(raw);
    } catch (e) {
      local = null;
    }
    const source = local && typeof local === "object" ? local : fallback;
    const headingSource = source.heading && typeof source.heading === "object"
      ? source.heading
      : (fallback.heading || {});
    const itemsSource = Array.isArray(source.items)
      ? source.items
      : (Array.isArray(fallback.items) ? fallback.items : []);
    return {
      heading: {
        title: contentText(headingSource.title),
        subtitle: contentText(headingSource.subtitle)
      },
      items: itemsSource
    };
  }

  function initGallery() {
    const grid = $("#gallery-grid");
    if (!grid) return;
    const data = readGalleryData();
    const titleEl = $("#gallery-title");
    const subtitleEl = $("#gallery-subtitle");
    if (titleEl) titleEl.textContent = data.heading.title || "世界掠影";
    if (subtitleEl) {
      subtitleEl.textContent = data.heading.subtitle;
      subtitleEl.hidden = !data.heading.subtitle;
    }

    const items = data.items
      .filter((item) => item && typeof item === "object" && contentText(item.title))
      .map((item) => {
        const rawSeed = Number(item.seed);
        const seed = Number.isFinite(rawSeed)
          ? Math.min(9999, Math.max(1, Math.trunc(rawSeed)))
          : 1;
        return {
          id: contentText(item.id),
          tag: contentText(item.tag),
          title: contentText(item.title),
          palette: GALLERY_PALETTES.indexOf(item.palette) >= 0 ? item.palette : "emerald",
          seed
        };
      });

    if (!items.length) {
      grid.innerHTML = "<div class=\"gallery-empty\">暂时还没有掠影，过一阵再来看看吧。</div>";
      return;
    }

    grid.innerHTML = items.map((item, index) => {
      const delay = index % 2 === 1 ? " d1" : "";
      const scene = { palette: item.palette, seed: item.seed, title: item.title };
      return "<div class=\"gallery-card reveal" + delay + "\" data-gallery-id=\"" +
        escapeHtml(item.id) + "\" data-title=\"" + escapeHtml(item.title) +
        "\" role=\"button\" tabindex=\"0\" aria-label=\"查看" + escapeHtml(item.title) + "\">" +
          "<div class=\"scene\" data-scene='" + escapeHtml(JSON.stringify(scene)) + "'></div>" +
          "<div class=\"gallery-tag\">" + escapeHtml(item.tag) + "</div>" +
          "<div class=\"gallery-caption\"><h3>" + escapeHtml(item.title) + "</h3><span>点击查看 →</span></div>" +
        "</div>";
    }).join("");
  }

  function initNavigation() {
    const header = $("#site-header");
    const toggle = $("#menu-toggle");
    const nav = $("#primary-nav");
    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const open = header.classList.toggle("nav-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
      });
      $$("a", nav).forEach((a) => a.addEventListener("click", () => {
        header.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      }));
    }

    const onScroll = () => {
      header && header.classList.toggle("scrolled", window.scrollY > 18);
      const top = $("#to-top");
      if (top) top.classList.toggle("show", window.scrollY > 760);
      // 当前所在章节
      const sections = $$("main section[id]");
      const links = $$(".nav-link");
      let current = window.scrollY < 280 ? "top" : "";
      sections.forEach((s) => {
        if (window.scrollY >= s.offsetTop - 160) current = s.id;
      });
      links.forEach((l) => {
        const href = l.getAttribute("href") || "";
        if (!href.startsWith("#")) return;
        l.classList.toggle("active", href === "#" + current);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const top = $("#to-top");
    if (top) top.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));
  }

  function initReveal() {
    const items = $$(".reveal");
    if (!("IntersectionObserver" in window) || reduceMotion) {
      items.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
    items.forEach((el) => io.observe(el));
  }

  function initDialogs() {
    // 世界掠影灯箱
    const lightbox = $("#lightbox");
    const lightboxTitle = $("#lightbox-title");
    const lightboxScene = $("#lightbox-scene");
    const openGallery = (card) => {
      if (!lightbox || !card) return;
      const scene = $(".scene", card);
      const title = card.getAttribute("data-title") || "";
      if (lightboxTitle) lightboxTitle.textContent = title;
      if (lightboxScene && scene) lightboxScene.innerHTML = scene.innerHTML;
      if (typeof lightbox.showModal === "function") {
        if (!lightbox.open) lightbox.showModal();
      } else {
        lightbox.setAttribute("open", "");
      }
    };
    document.addEventListener("click", (event) => {
      const card = event.target.closest ? event.target.closest(".gallery-card") : null;
      if (card) openGallery(card);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const card = event.target.closest ? event.target.closest(".gallery-card") : null;
      if (!card) return;
      event.preventDefault();
      openGallery(card);
    });

    // 公告详情（事件委托，公告动态刷新后仍然有效）
    const newsDialog = $("#news-dialog");
    document.addEventListener("click", (event) => {
      const btn = event.target.closest ? event.target.closest("[data-news-read]") : null;
      if (!btn || !newsDialog) return;
      const card = btn.closest(".news-card");
      if (!card) return;
      const full = $(".news-full", card);
      const t = $(".news-title", card);
      $("#news-dialog-title").textContent = t ? t.textContent : "";
      $("#news-dialog-meta").textContent =
        ($(".news-tag", card) ? $(".news-tag", card).textContent : "") + " · " +
        ($(".news-date", card) ? $(".news-date", card).textContent : "");
      $("#news-dialog-body").innerHTML = full ? full.innerHTML : "";
      if (typeof newsDialog.showModal === "function") newsDialog.showModal();
      else newsDialog.setAttribute("open", "");
    });

    $$("dialog").forEach((dlg) => {
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg) dlg.close();
      });
      $$("[data-close]", dlg).forEach((btn) => btn.addEventListener("click", () => dlg.close()));
    });
  }

  function initFaq() {
    const items = $$(".faq-item");
    items.forEach((d) => {
      d.addEventListener("toggle", () => {
        if (d.open) items.forEach((o) => { if (o !== d) o.open = false; });
      });
    });
  }

  function initScenes() {
    if (!window.VoxelScene) return;
    $$("[data-scene]").forEach((el) => {
      let opts = {};
      try { opts = JSON.parse(el.getAttribute("data-scene") || "{}"); } catch (e) { opts = {}; }
      window.VoxelScene.mount(el, opts);
    });
  }

  function initCanvas() {
    const canvas = $("#bg-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, dpr = 1;
    let stars = [], blocks = [];
    let raf = 0;

    function build() {
      stars = [];
      blocks = [];
      const count = Math.min(150, Math.max(50, Math.floor(w * h / 16000)));
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.9,
          r: 0.4 + Math.random() * 1.3,
          a: 0.15 + Math.random() * 0.5,
          tw: Math.random() * Math.PI * 2,
          sp: 0.4 + Math.random() * 0.9,
          teal: Math.random() < 0.12
        });
      }
      const nb = Math.min(16, Math.max(6, Math.floor(w / 130)));
      for (let i = 0; i < nb; i++) {
        blocks.push({
          x: Math.random() * w,
          y: Math.random() * h,
          s: 3 + Math.random() * 9,
          vy: 6 + Math.random() * 14,
          vx: (Math.random() - 0.5) * 8,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.4,
          a: 0.05 + Math.random() * 0.12,
          teal: Math.random() < 0.2
        });
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (reduceMotion) draw(0);
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      const time = t / 1000;
      for (const s of stars) {
        const alpha = reduceMotion ? s.a : s.a * (0.55 + 0.45 * Math.sin(time * s.sp + s.tw));
        ctx.beginPath();
        ctx.fillStyle = s.teal ? "rgba(78,219,198," + alpha.toFixed(3) + ")"
          : "rgba(255,232,186," + alpha.toFixed(3) + ")";
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const b of blocks) {
        if (!reduceMotion) {
          b.x += b.vx * 0.016;
          b.y -= b.vy * 0.016;
          b.rot += b.vr * 0.016;
          if (b.y < -40) { b.y = h + 30; b.x = Math.random() * w; }
          if (b.x < -40) b.x = w + 30;
          if (b.x > w + 40) b.x = -30;
        }
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = b.teal
          ? "rgba(78,219,198," + (b.a * 0.8).toFixed(3) + ")"
          : "rgba(255,210,122," + b.a.toFixed(3) + ")";
        ctx.fillRect(-b.s / 2, -b.s / 2, b.s, b.s);
        ctx.restore();
      }
      if (!reduceMotion) raf = requestAnimationFrame(draw);
    }

    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        if (reduceMotion) draw(0);
      }, 180);
    });

    resize();
    if (!reduceMotion) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    }
  }

  function init() {
    applyConfig();
    initAnnouncements();
    initGallery();
    initScenes();
    initCopyButtons();
    initNavigation();
    initReveal();
    initDialogs();
    initFaq();
    initCanvas();
  }

  window.addEventListener("storage", (event) => {
    const key = event.key;
    if (key !== null && key !== ANNOUNCEMENT_KEY && key !== GALLERY_KEY) return;
    if (key === null || key === ANNOUNCEMENT_KEY) {
      initAnnouncements();
      initReveal();
    }
    if (key === null || key === GALLERY_KEY) {
      initGallery();
      initScenes();
      initReveal();
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
