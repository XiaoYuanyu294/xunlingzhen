/* 发红包页面交互（前端演示，记录保存在 localStorage） */
(function () {
  "use strict";

  const STORAGE_KEY = "xlz_redpackets_v1";
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const TYPE_META = {
    points: { label: "贡献点红包", unit: "贡献点" },
    lottery: { label: "抽奖红包", unit: "贡献点" }
  };
  const LEGACY_TYPES = { coin: "points" };

  let type = "points";
  let mode = "random";
  let records = loadRecords();
  let toastTimer = 0;

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[ch]));
  }

  function normalizeRecord(rec) {
    if (!rec || typeof rec !== "object") return null;
    const typeKey = LEGACY_TYPES[rec.type] || rec.type;
    if (!TYPE_META[typeKey]) return null;
    return Object.assign({}, rec, { type: typeKey, unit: TYPE_META[typeKey].unit });
  }

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(data)) return [];
      const normalized = data.map(normalizeRecord).filter(Boolean);
      let changed = normalized.length !== data.length;
      if (!changed) {
        changed = normalized.some((rec, index) =>
          rec.type !== data[index].type || rec.unit !== data[index].unit);
      }
      if (changed) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized)); } catch (e) {}
      }
      return normalized;
    } catch (e) {
      return [];
    }
  }

  function saveRecords() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); } catch (e) {}
  }

  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function pad(n) { return String(n).padStart(2, "0"); }

  function formatTime(ts) {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return "";
    return d.getFullYear() + "." + pad(d.getMonth() + 1) + "." + pad(d.getDate()) +
      " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function unitOf(t) { return (TYPE_META[t] || TYPE_META.points).unit; }

  function readInputs() {
    const totalRaw = String($("#rp-total").value).trim();
    const countRaw = String($("#rp-count").value).trim();
    const total = Number(totalRaw);
    const count = Number(countRaw);
    const unit = unitOf(type);
    if (!/^[0-9]+$/.test(totalRaw) || !Number.isInteger(total) || total < 1) {
      return { ok: false, error: "请输入大于 0 的整数总金额" };
    }
    if (!/^[0-9]+$/.test(countRaw) || !Number.isInteger(count) || count < 1) {
      return { ok: false, error: "请输入大于 0 的整数份数" };
    }
    if (count > 100) return { ok: false, error: "红包份数最多 100 份" };
    if (total < count) {
      return { ok: false, error: "总" + unit + "不能少于份数（每份至少 1 " + unit + "）" };
    }
    if (mode === "equal" && total % count !== 0) {
      return { ok: false, error: "普通红包需要总金额能被份数整除，才能保证每份" + unit + "相同" };
    }
    return { ok: true, total, count, unit, per: mode === "equal" ? total / count : null };
  }

  function updateSummary() {
    const el = $("#rp-summary");
    if (!el) return;
    const r = readInputs();
    if (!r.ok) {
      el.textContent = r.error;
      el.classList.add("error");
      return;
    }
    el.classList.remove("error");
    if (mode === "equal") {
      el.textContent = "普通红包：" + r.total + " " + r.unit + " 等额分给 " + r.count +
        " 人（每人 " + r.per + " " + r.unit + "）";
    } else {
      el.textContent = "拼手气红包：" + r.total + " " + r.unit + " 随机分给 " + r.count + " 人";
    }
  }

  function selectType(t) {
    type = TYPE_META[t] ? t : "points";
    $$(".rp-type").forEach((b) => {
      const on = b.getAttribute("data-type") === type;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    updateSummary();
  }

  function selectMode(m) {
    mode = m === "equal" ? "equal" : "random";
    $$(".rp-mode").forEach((b) => {
      const on = b.getAttribute("data-mode") === mode;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    updateSummary();
  }

  function setTab(name) {
    const isSend = name !== "records";
    const tabSend = $("#tab-send"), tabRec = $("#tab-records");
    const panelSend = $("#panel-send"), panelRec = $("#panel-records");
    if (!tabSend || !tabRec || !panelSend || !panelRec) return;
    tabSend.classList.toggle("active", isSend);
    tabRec.classList.toggle("active", !isSend);
    tabSend.setAttribute("aria-selected", isSend ? "true" : "false");
    tabRec.setAttribute("aria-selected", isSend ? "false" : "true");
    panelSend.hidden = !isSend;
    panelRec.hidden = isSend;
    if (isSend) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function randomSplits(total, count) {
    if (count <= 1) return [total];
    const splits = [];
    let remaining = total;
    for (let left = count; left > 1; left--) {
      const max = remaining - (left - 1);
      const avg = Math.floor(remaining / left);
      let val = Math.round(avg * (0.55 + Math.random() * 0.9));
      val = Math.max(1, Math.min(max, val));
      splits.push(val);
      remaining -= val;
    }
    splits.push(remaining);
    for (let i = splits.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = splits[i]; splits[i] = splits[j]; splits[j] = tmp;
    }
    return splits;
  }

  function splitsPreview(rec) {
    const unit = unitOf(rec.type);
    if (rec.mode === "equal") {
      return "等额：" + rec.count + " 份，每人 " + (rec.total / rec.count) + " " + unit;
    }
    const arr = Array.isArray(rec.splits) ? rec.splits : [];
    if (!arr.length) return "";
    const shown = arr.slice(0, 12).map((n) => String(n)).join("、");
    return "随机拆分预览：" + shown + (arr.length > 12 ? " …（共 " + arr.length + " 份）" : "") + " " + unit;
  }

  function renderRecords() {
    const list = $("#rp-records");
    const empty = $("#rp-empty");
    if (!list || !empty) return;
    if (!records.length) {
      list.innerHTML = "";
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    list.innerHTML = records.map((rec) => {
      const meta = TYPE_META[rec.type] || TYPE_META.points;
      const modeLabel = rec.mode === "equal" ? "普通红包 · 等额" : "拼手气红包 · 随机";
      const pass = rec.pass ? escapeHtml(rec.pass) : "无需口令";
      const wish = rec.wish ? escapeHtml(rec.wish) : "—";
      const perText = rec.mode === "equal"
        ? "每人 <b>" + (rec.total / rec.count) + " " + meta.unit + "</b>"
        : "随机分配";
      return '<article class="rp-record">' +
        '<div class="rp-record-head">' +
          '<div class="rp-record-title"><span class="rp-badge">' + meta.label + '</span>' +
            '<span>' + rec.total + ' ' + meta.unit + '</span></div>' +
          '<time>' + formatTime(rec.createdAt) + '</time>' +
        '</div>' +
        '<div class="rp-record-main">' +
          '<span>份数 <b>' + rec.count + '</b></span>' +
          '<span>' + perText + '</span>' +
          '<span>' + modeLabel + '</span>' +
        '</div>' +
        '<div class="rp-record-extra">' +
          '<div><span class="key">口令</span>' + pass + '</div>' +
          '<div><span class="key">祝福语</span>' + wish + '</div>' +
          '<div><span class="key">拆分</span>' + escapeHtml(splitsPreview(rec)) + '</div>' +
        '</div>' +
        '<div class="rp-record-actions"><button class="rp-link-btn danger" type="button" data-delete="' +
          escapeHtml(rec.id) + '">删除记录</button></div>' +
      '</article>';
    }).join("");
  }

  function updateCount() {
    const c = $("#rp-record-count");
    if (c) c.textContent = String(records.length);
  }

  function showDialog(rec) {
    const dlg = $("#rp-dialog");
    const list = $("#rp-detail-list");
    if (!dlg || !list) return;
    const meta = TYPE_META[rec.type] || TYPE_META.points;
    const modeLabel = rec.mode === "equal" ? "普通红包（等额）" : "拼手气红包（随机）";
    const rows = [
      ["红包类型", meta.label],
      ["总金额", rec.total + " " + meta.unit],
      ["红包份数", rec.count + " 份"],
      ["红包方式", modeLabel],
      ["领取口令", rec.pass ? "「" + rec.pass + "」" : "无（无需口令）"],
      ["祝福语", rec.wish || "—"],
      ["拆分预览", splitsPreview(rec)],
      ["创建时间", formatTime(rec.createdAt)]
    ];
    list.innerHTML = rows.map(([k, v]) =>
      "<dt>" + escapeHtml(k) + "</dt><dd>" + escapeHtml(v) + "</dd>").join("");
    const title = $("#rp-sent-title");
    if (title) title.textContent = "「" + meta.label + "」已创建";
    if (typeof dlg.showModal === "function") {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute("open", "");
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const errEl = $("#rp-error");
    const res = readInputs();
    if (!res.ok) {
      if (errEl) errEl.textContent = res.error;
      updateSummary();
      toast(res.error);
      return;
    }
    if (errEl) errEl.textContent = "";
    const passEl = $("#rp-pass"), wishEl = $("#rp-wish");
    const splits = res.per !== null ? Array(res.count).fill(res.per) : randomSplits(res.total, res.count);
    const now = Date.now();
    const rec = {
      id: now.toString(36) + Math.random().toString(36).slice(2, 6),
      type,
      mode,
      total: res.total,
      count: res.count,
      unit: res.unit,
      pass: passEl ? passEl.value.trim().slice(0, 30) : "",
      wish: (wishEl && wishEl.value.trim()) || "恭喜发财，大吉大利！",
      splits,
      createdAt: now
    };
    records.unshift(rec);
    saveRecords();
    renderRecords();
    updateCount();
    showDialog(rec);
    if (wishEl) wishEl.value = "";
    if (passEl) passEl.value = "";
    toast("红包已创建（演示）");
  }

  function init() {
    if (!$("#rp-form")) return;
    const cfg = window.SERVER_CONFIG || {};
    document.title = "发红包 · " + (cfg.name || "寻灵镇") + " " + (cfg.nameEn || "XLZ-寻灵镇");

    $$(".rp-type").forEach((b) => b.addEventListener("click", () => selectType(b.getAttribute("data-type"))));
    $$(".rp-mode").forEach((b) => b.addEventListener("click", () => selectMode(b.getAttribute("data-mode"))));

    const tabSend = $("#tab-send"), tabRec = $("#tab-records");
    if (tabSend) tabSend.addEventListener("click", () => setTab("send"));
    if (tabRec) tabRec.addEventListener("click", () => setTab("records"));

    $("#rp-total").addEventListener("input", () => { $("#rp-error").textContent = ""; updateSummary(); });
    $("#rp-count").addEventListener("input", () => { $("#rp-error").textContent = ""; updateSummary(); });
    $("#rp-form").addEventListener("submit", handleSubmit);

    const list = $("#rp-records");
    if (list) {
      list.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-delete]");
        if (!btn) return;
        const id = btn.getAttribute("data-delete");
        const target = records.find((r) => r.id === id);
        if (!target) return;
        records = records.filter((r) => r.id !== id);
        saveRecords();
        renderRecords();
        updateCount();
        toast("记录已删除");
      });
    }

    const clearBtn = $("#rp-clear");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (!records.length) { toast("还没有红包记录"); return; }
        if (window.confirm("确定清空全部 " + records.length + " 条红包记录吗？此操作不可恢复。")) {
          records = [];
          saveRecords();
          renderRecords();
          updateCount();
          toast("红包记录已清空");
        }
      });
    }

    const viewBtn = $("#rp-view-records");
    if (viewBtn) {
      viewBtn.addEventListener("click", () => {
        const dlg = $("#rp-dialog");
        if (dlg && dlg.open) dlg.close();
        setTab("records");
      });
    }

    updateSummary();
    renderRecords();
    updateCount();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
