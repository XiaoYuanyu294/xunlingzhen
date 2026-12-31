/* 寻灵镇管理员面板交互：密钥登录、顶部公告、公告增删改、导出数据 */
(function () {
  "use strict";

  const cfg = window.ADMIN_CONFIG || {};
  const DATA_KEY = cfg.announcementStorageKey || "xlz_announcements_v1";
  const GALLERY_KEY = cfg.galleryStorageKey || "xlz_gallery_v1";
  const SESSION_KEY = cfg.sessionKey || "xlz_admin_session_v1";
  const KEY_HASH = String(cfg.keyHash || "").toLowerCase();
  const DATA_VERSION = 1;
  const GALLERY_MAX = 12;
  const GALLERY_PALETTES = [
    { key: "emerald", label: "翠绿 · 晨光" },
    { key: "autumn", label: "深秋 · 暖金" },
    { key: "snow", label: "初雪 · 冷白" },
    { key: "cherry", label: "樱花 · 粉霞" }
  ];
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const DEFAULT_DATA = clone(window.ANNOUNCEMENT_DATA || {
    version: DATA_VERSION,
    banner: { prefix: "", text: "", extra: "", enabled: true },
    news: []
  });
  const DEFAULT_GALLERY = clone(window.GALLERY_DATA || {
    version: DATA_VERSION,
    heading: { title: "世界掠影", subtitle: "" },
    items: []
  });
  const state = {
    data: null,
    gallery: null,
    selectedId: null,
    editingId: null,
    gallerySelectedId: null,
    galleryEditingId: null,
    newsDirty: false,
    bannerDirty: false,
    galleryDirty: false,
    galleryHeadingDirty: false
  };
  let toastTimer = 0;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function stringOf(value) {
    return String(value == null ? "" : value).trim();
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[ch]));
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function todayISO() {
    const d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function toISODate(value) {
    const raw = stringOf(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    const m = raw.match(/^(\d{4})[.\/](\d{1,2})[.\/](\d{1,2})$/);
    return m ? m[1] + "-" + pad(Number(m[2])) + "-" + pad(Number(m[3])) : "";
  }

  function isValidISODate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!m) return false;
    const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return date.getFullYear() === Number(m[1]) &&
      date.getMonth() === Number(m[2]) - 1 &&
      date.getDate() === Number(m[3]);
  }

  function formatNewsDate(value) {
    const iso = toISODate(value);
    return iso ? iso.replace(/-/g, ".") : "";
  }

  function uniqueId(used) {
    let id = "";
    do {
      id = "n-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
    } while (used.has(id));
    return id;
  }

  function uniqueIdInList() {
    const used = new Set(state.data ? state.data.news.map((item) => item.id) : []);
    return uniqueId(used);
  }

  function uniqueGalleryId(used) {
    let id = "";
    do {
      id = "g-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
    } while (used.has(id));
    return id;
  }

  function uniqueGalleryIdInList() {
    const used = new Set(state.gallery ? state.gallery.items.map((item) => item.id) : []);
    return uniqueGalleryId(used);
  }

  function paletteExists(key) {
    return GALLERY_PALETTES.some((palette) => palette.key === key);
  }

  function paletteLabel(key) {
    const found = GALLERY_PALETTES.find((palette) => palette.key === key);
    return found ? found.label : "翠绿 · 晨光";
  }

  function normalizeData(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    const defaultBanner = DEFAULT_DATA && DEFAULT_DATA.banner && typeof DEFAULT_DATA.banner === "object"
      ? DEFAULT_DATA.banner
      : { prefix: "", text: "", extra: "", enabled: true };
    const bannerSource = source.banner && typeof source.banner === "object"
      ? source.banner
      : defaultBanner;
    const banner = {
      prefix: stringOf(bannerSource.prefix),
      text: stringOf(bannerSource.text),
      extra: stringOf(bannerSource.extra),
      enabled: bannerSource.enabled !== false
    };

    const fallbackNews = Array.isArray(DEFAULT_DATA.news) ? DEFAULT_DATA.news : [];
    const newsSource = Array.isArray(source.news) ? source.news : fallbackNews;
    const used = new Set();
    const news = [];
    newsSource.forEach((item) => {
      if (!item || typeof item !== "object") return;
      let id = stringOf(item.id);
      if (!id || used.has(id)) id = uniqueId(used);
      used.add(id);
      news.push({
        id,
        tag: stringOf(item.tag) || "公告",
        date: toISODate(item.date),
        title: stringOf(item.title),
        excerpt: stringOf(item.excerpt),
        body: stringOf(item.body),
        pinned: Boolean(item.pinned)
      });
    });
    return { version: DATA_VERSION, banner, news };
  }

  function normalizeGalleryData(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    const defaultHeading = DEFAULT_GALLERY && DEFAULT_GALLERY.heading && typeof DEFAULT_GALLERY.heading === "object"
      ? DEFAULT_GALLERY.heading
      : { title: "世界掠影", subtitle: "" };
    const headingSource = source.heading && typeof source.heading === "object"
      ? source.heading
      : defaultHeading;
    const heading = {
      title: stringOf(headingSource.title) || stringOf(defaultHeading.title) || "世界掠影",
      subtitle: headingSource.subtitle !== undefined
        ? stringOf(headingSource.subtitle)
        : stringOf(defaultHeading.subtitle)
    };

    const fallbackItems = Array.isArray(DEFAULT_GALLERY.items) ? DEFAULT_GALLERY.items : [];
    const itemsSource = Array.isArray(source.items) ? source.items : fallbackItems;
    const used = new Set();
    const items = [];
    itemsSource.forEach((item) => {
      if (!item || typeof item !== "object") return;
      let id = stringOf(item.id);
      if (!id || used.has(id)) id = uniqueGalleryId(used);
      used.add(id);
      const rawSeed = Number(item.seed);
      const seed = Number.isInteger(rawSeed) && rawSeed >= 1 && rawSeed <= 9999 ? rawSeed : 1;
      items.push({
        id,
        tag: stringOf(item.tag) || "掠影",
        title: stringOf(item.title) || "未命名掠影",
        palette: paletteExists(item.palette) ? item.palette : "emerald",
        seed
      });
    });
    return { version: DATA_VERSION, heading, items };
  }

  function readGalleryLocalData() {
    try {
      const raw = localStorage.getItem(GALLERY_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function loadGalleryData() {
    const local = readGalleryLocalData();
    return normalizeGalleryData(local || DEFAULT_GALLERY);
  }

  function saveGalleryData(data) {
    try {
      localStorage.setItem(GALLERY_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function sortedNews() {
    if (!state.data) return [];
    return state.data.news.slice().sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return String(b.date || "").localeCompare(String(a.date || ""));
    });
  }

  function readLocalData() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function loadData() {
    const local = readLocalData();
    return normalizeData(local || DEFAULT_DATA);
  }

  function saveData(data) {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function setDocTitle(prefix) {
    const site = window.SERVER_CONFIG || {};
    document.title = prefix + " · " + (site.name || "寻灵镇") + " " + (site.nameEn || "XLZ-寻灵镇");
  }

  function hasKeyConfig() {
    return /^[0-9a-f]{64}$/.test(KEY_HASH);
  }

  function sessionReady() {
    try {
      return sessionStorage.getItem(SESSION_KEY) === KEY_HASH;
    } catch (e) {
      return false;
    }
  }

  async function sha256Hex(text) {
    if (!(window.crypto && window.crypto.subtle && window.TextEncoder)) {
      throw new Error("当前打开方式不支持密钥校验，请通过 http://localhost 或 HTTPS 访问管理面板。");
    }
    const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  function showGate() {
    const gate = $("#admin-gate");
    const panel = $("#admin-panel");
    if (gate) gate.hidden = false;
    if (panel) panel.hidden = true;
    setDocTitle("管理面板");
    const key = $("#admin-key");
    if (key) setTimeout(() => key.focus(), 0);
  }

  function showPanel() {
    const gate = $("#admin-gate");
    const panel = $("#admin-panel");
    if (gate) gate.hidden = true;
    if (panel) panel.hidden = false;
    setDocTitle("内容管理");
    state.data = loadData();
    state.gallery = loadGalleryData();
    state.selectedId = null;
    state.editingId = null;
    state.gallerySelectedId = null;
    state.galleryEditingId = null;
    state.newsDirty = false;
    state.bannerDirty = false;
    state.galleryDirty = false;
    state.galleryHeadingDirty = false;
    fillBannerForm();
    closeEditor();
    renderNewsList();
    const first = sortedNews()[0];
    if (first) openEditor(first.id, false);
    fillGalleryHeadingForm();
    closeGalleryEditor();
    renderGalleryList();
    const firstGallery = state.gallery.items[0];
    if (firstGallery) openGalleryEditor(firstGallery.id, false);
    setAdminTab("announcements");
  }

  function fillBannerForm() {
    const banner = state.data.banner;
    const enabled = $("#banner-enabled");
    const prefix = $("#banner-prefix");
    const text = $("#banner-text");
    const extra = $("#banner-extra");
    const error = $("#banner-error");
    if (enabled) enabled.checked = banner.enabled !== false;
    if (prefix) prefix.value = banner.prefix || "";
    if (text) text.value = banner.text || "";
    if (extra) extra.value = banner.extra || "";
    if (error) error.textContent = "";
  }

  function renderNewsList() {
    const list = $("#admin-news-list");
    const empty = $("#admin-news-empty");
    const count = $("#admin-news-count");
    const items = sortedNews();
    if (count) {
      const pinned = items.filter((item) => item.pinned).length;
      count.textContent = "共 " + items.length + " 条公告" + (pinned ? " · " + pinned + " 条置顶" : "");
    }
    if (empty) empty.hidden = items.length > 0;
    if (!list) return;

    list.innerHTML = items.map((item) => {
      const selected = item.id === state.selectedId;
      const tag = item.pinned ? "<span class=\"admin-news-pin\">置顶</span>" : "";
      return "<button class=\"admin-news-item" + (selected ? " is-selected" : "") +
        "\" type=\"button\" data-news-id=\"" + escapeHtml(item.id) +
        "\" aria-pressed=\"" + (selected ? "true" : "false") + "\">" +
          "<span class=\"admin-news-item-meta\">" +
            "<span class=\"admin-news-item-tags\">" + tag +
              "<span class=\"admin-news-item-tag\">" + escapeHtml(item.tag || "公告") + "</span>" +
            "</span>" +
            "<time>" + escapeHtml(formatNewsDate(item.date) || "未定日期") + "</time>" +
          "</span>" +
          "<strong>" + escapeHtml(item.title || "未命名公告") + "</strong>" +
          "<span class=\"admin-news-item-excerpt\">" + escapeHtml(item.excerpt || "暂无摘要") + "</span>" +
        "</button>";
    }).join("");
  }

  function openEditor(id, focus) {
    const form = $("#admin-news-form");
    const placeholder = $("#admin-editor-placeholder");
    const titleInput = $("#news-title");
    if (!form) return;

    const item = id ? state.data.news.find((entry) => entry.id === id) : null;
    if (id && !item) return;

    state.editingId = item ? item.id : null;
    state.selectedId = item ? item.id : null;
    state.newsDirty = false;

    $("#admin-form-title").textContent = item ? "编辑公告" : "新建公告";
    $("#news-id").value = item ? item.id : "";
    $("#news-tag").value = item ? (item.tag || "") : "公告";
    $("#news-date").value = item ? (toISODate(item.date) || "") : todayISO();
    $("#news-title").value = item ? (item.title || "") : "";
    $("#news-excerpt").value = item ? (item.excerpt || "") : "";
    $("#news-body").value = item ? (item.body || "") : "";
    $("#news-pinned").checked = item ? Boolean(item.pinned) : false;
    $("#admin-news-error").textContent = "";

    const deleteBtn = $("#admin-news-delete");
    if (deleteBtn) deleteBtn.hidden = !item;

    if (placeholder) placeholder.hidden = true;
    form.hidden = false;
    renderNewsList();

    if (focus && titleInput) {
      try { titleInput.focus({ preventScroll: true }); } catch (e) { titleInput.focus(); }
    }
  }

  function closeEditor() {
    const form = $("#admin-news-form");
    const placeholder = $("#admin-editor-placeholder");
    if (form) form.hidden = true;
    if (placeholder) placeholder.hidden = false;
    state.editingId = null;
    state.selectedId = null;
    state.newsDirty = false;
    const error = $("#admin-news-error");
    if (error) error.textContent = "";
    const deleteBtn = $("#admin-news-delete");
    if (deleteBtn) deleteBtn.hidden = true;
  }

  function requestOpenEditor(id) {
    if (state.newsDirty && !window.confirm("当前公告有尚未保存的修改，切换后会丢失。继续吗？")) return;
    openEditor(id, true);
  }

  function requestCloseEditor() {
    if (state.newsDirty && !window.confirm("当前公告有尚未保存的修改，取消后会丢失。继续吗？")) return;
    closeEditor();
    renderNewsList();
  }

  function readNewsForm() {
    return {
      tag: $("#news-tag").value.trim(),
      date: $("#news-date").value,
      title: $("#news-title").value.trim(),
      excerpt: $("#news-excerpt").value.trim(),
      body: $("#news-body").value.trim(),
      pinned: $("#news-pinned").checked
    };
  }

  function validateNews(item) {
    if (!item.tag) return { message: "请填写分类标签。", field: "#news-tag" };
    if (item.tag.length > 16) return { message: "分类标签最多 16 个字。", field: "#news-tag" };
    if (!isValidISODate(item.date)) return { message: "请选择有效的发布日期。", field: "#news-date" };
    if (!item.title) return { message: "请填写公告标题。", field: "#news-title" };
    if (item.title.length > 60) return { message: "标题最多 60 个字。", field: "#news-title" };
    if (!item.excerpt) return { message: "请填写公告摘要。", field: "#news-excerpt" };
    if (item.excerpt.length > 180) return { message: "摘要最多 180 个字。", field: "#news-excerpt" };
    if (!item.body) return { message: "请填写公告正文。", field: "#news-body" };
    if (item.body.length > 8000) return { message: "正文最多 8000 个字。", field: "#news-body" };
    return null;
  }

  function showNewsError(message, field) {
    const error = $("#admin-news-error");
    if (error) error.textContent = message || "";
    if (field) {
      const input = $(field);
      if (input) input.focus();
    }
  }

  function handleNewsSubmit(event) {
    event.preventDefault();
    const item = readNewsForm();
    const invalid = validateNews(item);
    if (invalid) {
      showNewsError(invalid.message, invalid.field);
      return;
    }

    const next = clone(state.data);
    let savedId = state.editingId;
    if (savedId) {
      const index = next.news.findIndex((entry) => entry.id === savedId);
      if (index < 0) {
        showNewsError("找不到正在编辑的公告，请重新选择。");
        return;
      }
      next.news[index] = Object.assign({ id: savedId }, item);
    } else {
      savedId = uniqueIdInList();
      next.news.push(Object.assign({ id: savedId }, item));
    }

    if (!saveData(next)) {
      showNewsError("保存失败：浏览器本地存储不可用（可能处于隐私模式或被禁用）。");
      return;
    }

    state.data = next;
    state.newsDirty = false;
    state.editingId = savedId;
    state.selectedId = savedId;
    openEditor(savedId, false);
    toast("公告已保存，刷新首页即可在当前浏览器看到");
  }

  function handleNewsDelete() {
    if (!state.editingId) return;
    const target = state.data.news.find((item) => item.id === state.editingId);
    if (!target) return;
    if (!window.confirm("确定删除公告「" + (target.title || "未命名公告") + "」吗？\n删除后当前浏览器将不再显示这条公告。")) return;

    const next = clone(state.data);
    next.news = next.news.filter((item) => item.id !== state.editingId);
    if (!saveData(next)) {
      showNewsError("删除失败：浏览器本地存储不可用。");
      return;
    }
    state.data = next;
    state.newsDirty = false;
    state.editingId = null;
    state.selectedId = null;
    closeEditor();
    renderNewsList();
    toast("公告已删除");
  }

  function handleBannerSubmit(event) {
    event.preventDefault();
    const error = $("#banner-error");
    const prefix = $("#banner-prefix").value.trim();
    const text = $("#banner-text").value.trim();
    const extra = $("#banner-extra").value.trim();
    const enabled = $("#banner-enabled").checked;

    if (enabled && !prefix) {
      if (error) error.textContent = "显示顶部公告时，请填写开头强调词。";
      $("#banner-prefix").focus();
      return;
    }
    if (enabled && !text) {
      if (error) error.textContent = "显示顶部公告时，请填写公告内容。";
      $("#banner-text").focus();
      return;
    }
    if (prefix.length > 12 || text.length > 80 || extra.length > 32) {
      if (error) error.textContent = "顶部公告内容超出长度限制。";
      return;
    }

    const next = clone(state.data);
    next.banner = { prefix, text, extra, enabled };
    if (!saveData(next)) {
      if (error) error.textContent = "保存失败：浏览器本地存储不可用（可能处于隐私模式或被禁用）。";
      return;
    }
    state.data = next;
    state.bannerDirty = false;
    if (error) error.textContent = "";
    toast("顶部公告已保存，刷新首页即可在当前浏览器看到");
  }

  function setAdminTab(name) {
    const target = name === "gallery" ? "gallery" : "announcements";
    $$(".admin-tab").forEach((tab) => {
      const active = tab.getAttribute("data-admin-tab") === target;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    const announcements = $("#panel-admin-announcements");
    const gallery = $("#panel-admin-gallery");
    if (announcements) announcements.hidden = target !== "announcements";
    if (gallery) gallery.hidden = target !== "gallery";
    if (target === "gallery") updateGalleryPreview();
  }

  function fillGalleryHeadingForm() {
    const heading = state.gallery.heading;
    const title = $("#gallery-heading-title");
    const subtitle = $("#gallery-heading-subtitle");
    const error = $("#gallery-heading-error");
    if (title) title.value = heading.title || "";
    if (subtitle) subtitle.value = heading.subtitle || "";
    if (error) error.textContent = "";
  }

  function renderGalleryList() {
    const list = $("#gallery-list");
    const empty = $("#gallery-empty");
    const count = $("#admin-gallery-count");
    const items = state.gallery.items;
    if (count) count.textContent = "共 " + items.length + " 张掠影";
    if (empty) empty.hidden = items.length > 0;
    if (!list) return;

    list.innerHTML = items.map((item) => {
      const selected = item.id === state.gallerySelectedId;
      const thumb = window.VoxelScene
        ? window.VoxelScene.create({ palette: item.palette, seed: item.seed, title: "掠影预览" })
        : "";
      return "<button class=\"admin-news-item admin-gallery-item" + (selected ? " is-selected" : "") +
        "\" type=\"button\" data-gallery-id=\"" + escapeHtml(item.id) +
        "\" aria-pressed=\"" + (selected ? "true" : "false") + "\">" +
          "<span class=\"admin-gallery-thumb\" aria-hidden=\"true\">" + thumb + "</span>" +
          "<span class=\"admin-gallery-item-body\">" +
            "<span class=\"admin-news-item-meta\">" +
              "<span class=\"admin-news-item-tags\"><span class=\"admin-news-item-tag\">" +
                escapeHtml(item.tag || "掠影") +
              "</span></span>" +
              "<time>" + escapeHtml(paletteLabel(item.palette)) + " · #" + item.seed + "</time>" +
            "</span>" +
            "<strong>" + escapeHtml(item.title || "未命名掠影") + "</strong>" +
          "</span>" +
        "</button>";
    }).join("");
  }

  function updateGalleryPreview() {
    const form = $("#gallery-form");
    const preview = $("#gallery-preview");
    if (!form || form.hidden || !preview || !window.VoxelScene) return;
    const paletteValue = $("#gallery-palette").value;
    const palette = paletteExists(paletteValue) ? paletteValue : "emerald";
    const rawSeed = Number($("#gallery-seed").value);
    const seed = Number.isInteger(rawSeed) && rawSeed >= 1 && rawSeed <= 9999 ? rawSeed : 1;
    const title = $("#gallery-item-title").value.trim() || "掠影预览";
    window.VoxelScene.mount(preview, { palette, seed, title });
  }

  function openGalleryEditor(id, focus) {
    const form = $("#gallery-form");
    const placeholder = $("#gallery-editor-placeholder");
    const titleInput = $("#gallery-item-title");
    if (!form) return;

    const item = id ? state.gallery.items.find((entry) => entry.id === id) : null;
    if (id && !item) return;

    state.galleryEditingId = item ? item.id : null;
    state.gallerySelectedId = item ? item.id : null;
    state.galleryDirty = false;

    $("#gallery-form-title").textContent = item ? "编辑掠影" : "新建掠影";
    $("#gallery-id").value = item ? item.id : "";
    $("#gallery-tag").value = item ? (item.tag || "") : "掠影";
    $("#gallery-item-title").value = item ? (item.title || "") : "";
    $("#gallery-palette").value = item ? item.palette : "emerald";
    $("#gallery-seed").value = item ? String(item.seed) : "61";
    $("#gallery-error").textContent = "";

    const deleteBtn = $("#gallery-delete");
    if (deleteBtn) deleteBtn.hidden = !item;

    if (placeholder) placeholder.hidden = true;
    form.hidden = false;
    renderGalleryList();
    updateGalleryPreview();

    if (focus && titleInput) {
      try { titleInput.focus({ preventScroll: true }); } catch (e) { titleInput.focus(); }
    }
  }

  function closeGalleryEditor() {
    const form = $("#gallery-form");
    const placeholder = $("#gallery-editor-placeholder");
    if (form) form.hidden = true;
    if (placeholder) placeholder.hidden = false;
    state.galleryEditingId = null;
    state.gallerySelectedId = null;
    state.galleryDirty = false;
    const error = $("#gallery-error");
    if (error) error.textContent = "";
    const deleteBtn = $("#gallery-delete");
    if (deleteBtn) deleteBtn.hidden = true;
  }

  function requestOpenGalleryEditor(id) {
    if (id === null && state.gallery.items.length >= GALLERY_MAX) {
      toast("最多添加 " + GALLERY_MAX + " 张掠影。");
      return;
    }
    if (state.galleryDirty && !window.confirm("当前掠影有尚未保存的修改，切换后会丢失。继续吗？")) return;
    openGalleryEditor(id, true);
  }

  function requestCloseGalleryEditor() {
    if (state.galleryDirty && !window.confirm("当前掠影有尚未保存的修改，取消后会丢失。继续吗？")) return;
    closeGalleryEditor();
    renderGalleryList();
  }

  function readGalleryForm() {
    return {
      tag: $("#gallery-tag").value.trim(),
      title: $("#gallery-item-title").value.trim(),
      palette: $("#gallery-palette").value,
      seed: Number($("#gallery-seed").value)
    };
  }

  function validateGalleryItem(item) {
    if (!item.tag) return { message: "请填写左上角标签。", field: "#gallery-tag" };
    if (item.tag.length > 16) return { message: "标签最多 16 个字。", field: "#gallery-tag" };
    if (!item.title) return { message: "请填写卡片标题。", field: "#gallery-item-title" };
    if (item.title.length > 30) return { message: "标题最多 30 个字。", field: "#gallery-item-title" };
    if (!paletteExists(item.palette)) return { message: "请选择有效的场景配色。", field: "#gallery-palette" };
    if (!Number.isInteger(item.seed) || item.seed < 1 || item.seed > 9999) {
      return { message: "随机种子需要是 1–9999 的整数。", field: "#gallery-seed" };
    }
    return null;
  }

  function showGalleryError(message, field) {
    const error = $("#gallery-error");
    if (error) error.textContent = message || "";
    if (field) {
      const input = $(field);
      if (input) input.focus();
    }
  }

  function handleGallerySubmit(event) {
    event.preventDefault();
    const item = readGalleryForm();
    const invalid = validateGalleryItem(item);
    if (invalid) {
      showGalleryError(invalid.message, invalid.field);
      return;
    }
    if (!state.galleryEditingId && state.gallery.items.length >= GALLERY_MAX) {
      showGalleryError("最多添加 " + GALLERY_MAX + " 张掠影，请先删除不需要的卡片。");
      return;
    }

    const next = clone(state.gallery);
    let savedId = state.galleryEditingId;
    if (savedId) {
      const index = next.items.findIndex((entry) => entry.id === savedId);
      if (index < 0) {
        showGalleryError("找不到正在编辑的掠影，请重新选择。");
        return;
      }
      next.items[index] = Object.assign({ id: savedId }, item);
    } else {
      savedId = uniqueGalleryIdInList();
      next.items.push(Object.assign({ id: savedId }, item));
    }

    if (!saveGalleryData(next)) {
      showGalleryError("保存失败：浏览器本地存储不可用（可能处于隐私模式或被禁用）。");
      return;
    }

    state.gallery = next;
    state.galleryDirty = false;
    state.galleryEditingId = savedId;
    state.gallerySelectedId = savedId;
    openGalleryEditor(savedId, false);
    toast("掠影已保存，刷新首页即可在当前浏览器看到");
  }

  function handleGalleryDelete() {
    if (!state.galleryEditingId) return;
    const target = state.gallery.items.find((item) => item.id === state.galleryEditingId);
    if (!target) return;
    if (!window.confirm("确定删除掠影「" + (target.title || "未命名掠影") + "」吗？\n删除后当前浏览器首页将不再显示这张掠影。")) return;

    const next = clone(state.gallery);
    next.items = next.items.filter((item) => item.id !== state.galleryEditingId);
    if (!saveGalleryData(next)) {
      showGalleryError("删除失败：浏览器本地存储不可用。");
      return;
    }
    state.gallery = next;
    state.galleryDirty = false;
    state.galleryEditingId = null;
    state.gallerySelectedId = null;
    closeGalleryEditor();
    renderGalleryList();
    toast("掠影已删除");
  }

  function handleGalleryHeadingSubmit(event) {
    event.preventDefault();
    const error = $("#gallery-heading-error");
    const title = $("#gallery-heading-title").value.trim();
    const subtitle = $("#gallery-heading-subtitle").value.trim();
    if (!title) {
      if (error) error.textContent = "请填写区块标题。";
      $("#gallery-heading-title").focus();
      return;
    }
    if (title.length > 20) {
      if (error) error.textContent = "区块标题最多 20 个字。";
      return;
    }
    if (subtitle.length > 80) {
      if (error) error.textContent = "副标题最多 80 个字。";
      return;
    }
    const next = clone(state.gallery);
    next.heading = { title, subtitle };
    if (!saveGalleryData(next)) {
      if (error) error.textContent = "保存失败：浏览器本地存储不可用（可能处于隐私模式或被禁用）。";
      return;
    }
    state.gallery = next;
    state.galleryHeadingDirty = false;
    if (error) error.textContent = "";
    toast("掠影区块文案已保存，刷新首页即可在当前浏览器看到");
  }

  function handleGalleryReset() {
    if (!window.confirm("恢复默认掠影？当前浏览器里保存的全部掠影修改都会被清除，已导出的文件不受影响。")) return;
    try {
      localStorage.removeItem(GALLERY_KEY);
    } catch (e) {}
    state.gallery = normalizeGalleryData(DEFAULT_GALLERY);
    state.gallerySelectedId = null;
    state.galleryEditingId = null;
    state.galleryDirty = false;
    state.galleryHeadingDirty = false;
    fillGalleryHeadingForm();
    closeGalleryEditor();
    renderGalleryList();
    toast("已恢复默认掠影");
  }

  function handleGalleryExport() {
    if (state.galleryDirty || state.galleryHeadingDirty) {
      if (!window.confirm("有尚未保存的修改，导出的掠影数据不会包含它们。仍要导出吗？")) return;
    }
    const content = [
      "/* 寻灵镇「世界掠影」数据 —— 由管理员面板导出（" + new Date().toLocaleString("zh-CN") + "）。",
      " * 用本文件覆盖站点 assets/js/gallery.js 并重新上传，所有访客即可看到这些掠影。",
      " * palette: emerald 翠绿 / autumn 深秋 / snow 初雪 / cherry 樱花；seed: 1–9999。",
      " */",
      "window.GALLERY_DATA = " + JSON.stringify(state.gallery, null, 2) + ";",
      ""
    ].join("\n");
    try {
      const blob = new Blob([content], { type: "text/javascript;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "gallery.js";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1800);
      toast("已导出 gallery.js，覆盖站点文件并重新上传即可发布");
    } catch (e) {
      toast("导出失败，请换一个浏览器再试。");
    }
  }

  function handleReset() {
    if (!window.confirm("恢复默认公告？当前浏览器里保存的全部公告修改都会被清除，已导出的文件不受影响。")) return;
    try {
      localStorage.removeItem(DATA_KEY);
    } catch (e) {}
    state.data = normalizeData(DEFAULT_DATA);
    state.selectedId = null;
    state.editingId = null;
    state.newsDirty = false;
    state.bannerDirty = false;
    fillBannerForm();
    closeEditor();
    renderNewsList();
    toast("已恢复默认公告");
  }

  function handleExport() {
    if (state.newsDirty || state.bannerDirty) {
      if (!window.confirm("有尚未保存的修改，导出的公告数据不会包含它们。仍要导出吗？")) return;
    }

    const content = [
      "/* 寻灵镇公告数据 —— 由管理员面板导出（" + new Date().toLocaleString("zh-CN") + "）。",
      " * 用本文件覆盖站点 assets/js/announcements.js 并重新上传，所有访客即可看到这些公告。",
      " * 正文支持简单格式：空行分段、## 小标题、- 列表项；其余文字会按普通文本安全显示。",
      " */",
      "window.ANNOUNCEMENT_DATA = " + JSON.stringify(state.data, null, 2) + ";",
      ""
    ].join("\n");

    try {
      const blob = new Blob([content], { type: "text/javascript;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "announcements.js";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1800);
      toast("已导出 announcements.js，覆盖站点文件并重新上传即可发布");
    } catch (e) {
      toast("导出失败，请换一个浏览器再试。");
    }
  }

  function handleLogout() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
    const key = $("#admin-key");
    if (key) key.value = "";
    showGate();
    toast("已退出管理");
  }

  function init() {
    if (!$("#admin-login-form")) return;

    $("#admin-login-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const keyInput = $("#admin-key");
      const error = $("#admin-login-error");
      const submit = $("#admin-login-submit");
      const key = keyInput ? keyInput.value : "";

      if (error) error.textContent = "";
      if (!key.trim()) {
        if (error) error.textContent = "请输入管理密钥。";
        if (keyInput) keyInput.focus();
        return;
      }
      if (!hasKeyConfig()) {
        if (error) error.textContent = "站点尚未配置管理密钥，请在 assets/js/admin-config.js 中填写 keyHash。";
        return;
      }

      if (submit) {
        submit.disabled = true;
        submit.textContent = "正在验证…";
      }
      try {
        const digest = await sha256Hex(key);
        if (digest !== KEY_HASH) {
          if (error) error.textContent = "密钥不正确，请检查后重试。";
          if (keyInput) keyInput.select();
          return;
        }
        try {
          sessionStorage.setItem(SESSION_KEY, KEY_HASH);
        } catch (e) {
          if (error) error.textContent = "浏览器会话存储不可用，无法保持登录状态。";
          return;
        }
        keyInput.value = "";
        showPanel();
        toast("验证成功，欢迎回来");
      } catch (err) {
        if (error) error.textContent = err.message || "验证失败，请稍后再试。";
      } finally {
        if (submit) {
          submit.disabled = false;
          submit.textContent = "进入管理面板";
        }
      }
    });

    const toggle = $("#admin-key-toggle");
    if (toggle) {
      toggle.addEventListener("click", () => {
        const input = $("#admin-key");
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        toggle.textContent = show ? "隐藏" : "显示";
        toggle.setAttribute("aria-label", show ? "隐藏密钥" : "显示密钥");
        input.focus();
      });
    }

    const keyInput = $("#admin-key");
    if (keyInput) {
      keyInput.addEventListener("input", () => {
        const error = $("#admin-login-error");
        if (error) error.textContent = "";
      });
    }

    $("#admin-logout").addEventListener("click", handleLogout);
    $$(".admin-tab").forEach((tab) => {
      tab.addEventListener("click", () => setAdminTab(tab.getAttribute("data-admin-tab")));
    });
    $$("#admin-banner-form input").forEach((input) => {
      input.addEventListener("input", () => { state.bannerDirty = true; });
    });
    $("#admin-banner-form").addEventListener("submit", handleBannerSubmit);

    $("#admin-news-list").addEventListener("click", (event) => {
      const button = event.target.closest ? event.target.closest("[data-news-id]") : null;
      if (!button) return;
      requestOpenEditor(button.getAttribute("data-news-id"));
    });
    $("#admin-new").addEventListener("click", () => requestOpenEditor(null));
    $("#admin-form-cancel").addEventListener("click", requestCloseEditor);
    $("#admin-news-delete").addEventListener("click", handleNewsDelete);
    $("#admin-news-form").addEventListener("submit", handleNewsSubmit);
    $$("#admin-news-form input, #admin-news-form textarea").forEach((input) => {
      input.addEventListener("input", () => { state.newsDirty = true; });
    });

    $("#admin-export").addEventListener("click", handleExport);
    $("#admin-reset").addEventListener("click", handleReset);

    $("#gallery-heading-form").addEventListener("submit", handleGalleryHeadingSubmit);
    $("#gallery-heading-form").addEventListener("input", () => { state.galleryHeadingDirty = true; });

    $("#gallery-list").addEventListener("click", (event) => {
      const button = event.target.closest ? event.target.closest("[data-gallery-id]") : null;
      if (!button) return;
      requestOpenGalleryEditor(button.getAttribute("data-gallery-id"));
    });
    $("#gallery-new").addEventListener("click", () => requestOpenGalleryEditor(null));
    $("#gallery-form-cancel").addEventListener("click", requestCloseGalleryEditor);
    $("#gallery-delete").addEventListener("click", handleGalleryDelete);
    $("#gallery-form").addEventListener("submit", handleGallerySubmit);
    ["input", "change"].forEach((eventName) => {
      $("#gallery-form").addEventListener(eventName, (event) => {
        state.galleryDirty = true;
        const target = event.target;
        if (target && ["gallery-palette", "gallery-seed", "gallery-item-title"].indexOf(target.id) >= 0) {
          updateGalleryPreview();
        }
      });
    });
    $("#gallery-export").addEventListener("click", handleGalleryExport);
    $("#gallery-reset").addEventListener("click", handleGalleryReset);

    if (sessionReady() && hasKeyConfig()) {
      showPanel();
    } else {
      showGate();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
