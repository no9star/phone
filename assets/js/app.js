/* =========================================================
   玖號追星日常 — 前台互動
   ========================================================= */
(function () {
  "use strict";

  const CFG = window.SITE_CONFIG || {};
  const CT = window.SITE_CONTENT || {};

  /* 匯款資訊（改這裡即可全站同步） */
  const BANK = { bank: "台新銀行（812）", acct: "20511000236288", name: "劉*薇" };
  const PICKUP_LABEL = {
    meet: "台北捷運中山站面交",
    post: "黑貓郵寄到府（運費 NT$250）"
  };
  function pickupLabel(v) { return PICKUP_LABEL[v] || PICKUP_LABEL.meet; }
  function applyContent() {
    document.querySelectorAll("[data-c]").forEach((el) => {
      const k = el.dataset.c;
      if (CT[k]) el.textContent = CT[k];
    });
    const note = document.getElementById("plansNote");
    if (note && CT.plansNote) note.textContent = CT.plansNote;
    renderViews();
  }

  function escH(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }
  function ytId(url) {
    const m = String(url || "").match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : "";
  }
  function renderViews() {
    const boxes = document.querySelectorAll("[data-views]");
    if (!boxes.length) return;
    const list = Array.isArray(CT.views) ? CT.views : [];
    boxes.forEach((box) => {
      const max = Number(box.dataset.views) || 99;
      if (!list.length) {
        box.innerHTML = '<div class="view-empty">還沒有上傳視角影片，從管理後台「演唱會視角」新增就會出現在這裡。</div>';
        return;
      }
      box.innerHTML = list.slice(0, max).map((v) => {
        const id = ytId(v.video);
        const poster = v.poster || (id ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" : "");
        const localVideo = /^assets\/video\/[a-zA-Z0-9_-]+\.mp4$/.test(String(v.video || "")) ? v.video : "";
        const media = localVideo
          ? '<div class="view-media local-video"><video controls playsinline preload="metadata" poster="' + escH(poster) + '" aria-label="' + escH(v.title || "演唱會實拍") + '"><source src="' + escH(localVideo) + '" type="video/mp4">你的瀏覽器不支援影片播放</video></div>'
          : id
          ? '<button class="view-media" type="button" data-play="' + id + '" aria-label="播放 ' + escH(v.title || v.seat) + '">' +
              (poster ? '<img src="' + escH(poster) + '" alt="" loading="lazy">' : "") +
              '<span class="view-play">▶</span></button>'
          : '<div class="view-media is-empty"><span class="vseat">' + escH(v.seat || v.venue || "視角") + '</span><small>影片準備中</small></div>';
        return '<article class="view-card">' + media +
          '<div class="view-body">' +
            '<div class="view-tags"><span>' + escH(v.venue) + '</span><span>' + escH(v.seat) + '</span></div>' +
            '<h3>' + escH(v.title) + '</h3>' +
            '<p>' + escH(v.desc) + '</p>' +
            '<div class="view-foot"><span>' + escH(v.model) + '</span>' +
              (id ? '<a class="link-u" href="https://www.youtube.com/watch?v=' + id + '" target="_blank" rel="noopener">YouTube 看</a>' : "") +
            '</div>' +
          '</div></article>';
      }).join("");
      box.querySelectorAll("[data-play]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.play;
          const wrap = document.createElement("div");
          wrap.className = "view-media playing";
          wrap.innerHTML = '<iframe src="https://www.youtube.com/embed/' + id + '?autoplay=1&rel=0" title="演唱會視角" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
          btn.replaceWith(wrap);
        });
      });
    });
  }
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const NT = (n) => "NT$" + Number(n || 0).toLocaleString("en-US");
  const DOW = ["日", "一", "二", "三", "四", "五", "六"];
  const TODAY = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();

  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function fmtDate(d) {
    return d.getFullYear() + " 年 " + (d.getMonth() + 1) + " 月 " + d.getDate() + " 日（" + DOW[d.getDay()] + "）";
  }
  function fmtShort(d) {
    return (d.getMonth() + 1) + "/" + d.getDate() + "（" + DOW[d.getDay()] + "）";
  }
  function daysBetween(a, b) {
    return Math.round((b.setHours(0, 0, 0, 0) - a.setHours(0, 0, 0, 0)) / 86400000) + 1;
  }
  function normalizePhone(v) { return String(v || "").replace(/[^0-9]/g, ""); }
  function toast(msg) {
    let el = $(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; document.body.appendChild(el); }
    el.textContent = msg;
    requestAnimationFrame(() => el.classList.add("show"));
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function copyText(txt, okMsg) {
    const done = () => toast(okMsg || "已複製");
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(txt).then(done).catch(() => fallback());
    } else { fallback(); }
    function fallback() {
      const ta = document.createElement("textarea");
      ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("請長按選取複製"); }
      document.body.removeChild(ta);
    }
  }

  /* ---------------- storage ---------------- */
  const DB = {
    key: "no9_orders_v1",
    mkey: "no9_members_v1",
    orders() { try { return JSON.parse(localStorage.getItem(this.key) || "[]"); } catch (e) { return []; } },
    save(order) {
      const list = this.orders();
      list.unshift(order);
      localStorage.setItem(this.key, JSON.stringify(list.slice(0, 60)));
    },
    members() { try { return JSON.parse(localStorage.getItem(this.mkey) || "[]"); } catch (e) { return []; } },
    addMember(phone) {
      if (!phone) return;
      const list = this.members();
      if (list.indexOf(phone) === -1) { list.push(phone); localStorage.setItem(this.mkey, JSON.stringify(list)); }
    },
    isMember(phone) {
      const p = normalizePhone(phone);
      if (!p) return false;
      if (CFG.demoMemberPhone && p === normalizePhone(CFG.demoMemberPhone)) return true;
      return this.members().indexOf(p) > -1;
    },
    claim(code) {
      try {
        const c = JSON.parse(localStorage.getItem("no9_coupons_v1") || "[]");
        if (c.indexOf(code) === -1) c.push(code);
        localStorage.setItem("no9_coupons_v1", JSON.stringify(c));
      } catch (e) {}
    },
    claimed() { try { return JSON.parse(localStorage.getItem("no9_coupons_v1") || "[]"); } catch (e) { return []; } }
  };

  /* ---------------- header / quick menu ---------------- */
  $$("[data-line-link]").forEach((a) => { if (CFG.lineUrl) a.href = CFG.lineUrl; });
  $$("[data-line-id]").forEach((el) => { if (CFG.lineId) el.textContent = CFG.lineId; });
  $$("[data-brand]").forEach((el) => { if (CFG.brand) el.textContent = CFG.brand; });
  $$("[data-phone]").forEach((el) => { if (CFG.phone) el.textContent = CFG.phone; });
  $$("[data-email]").forEach((el) => { if (CFG.email) el.textContent = CFG.email; });
  $$("[data-meet]").forEach((el) => { if (CFG.meetPoint) el.textContent = CFG.meetPoint; });
  $$("[data-hours]").forEach((el) => { if (CFG.hours) el.textContent = CFG.hours; });

  const qm = $(".qm");
  if (qm) {
    const btn = $(".qm-btn", qm);
    btn.addEventListener("click", () => {
      const open = qm.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", (e) => { if (!qm.contains(e.target)) qm.classList.remove("open"); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") qm.classList.remove("open"); });
  }

  const burger = $(".burger");
  if (burger) {
    burger.addEventListener("click", () => {
      const nav = $(".nav");
      if (!nav) return;
      const open = nav.classList.toggle("nav-open");
      nav.style.cssText = open
        ? "display:flex;position:absolute;top:66px;left:0;right:0;background:#F9F5EB;flex-direction:column;gap:0;padding:10px 22px 18px;border-bottom:1px solid rgba(19,38,43,.14);margin:0"
        : "";
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ---------------- plans table ---------------- */
  const planBody = document.getElementById("planBody");
  if (planBody) {
    const rows = MODELS.map((m) => '<tr><td data-label="機型"><b>' + m.name + '</b><small>' + m.spec + '</small></td>' +
      '<td data-label="日租金"><b>' + NT(m.price) + '</b></td>' +
      '<td data-label="第 3 天起">' + (m.price3 === m.price ? '依天數計' : NT(m.price3) + ' / 天') + '</td>' +
      '<td data-label="押金">' + (Number(m.deposit) === 0 ? "-" : NT(m.deposit)) + '</td>' +
      '<td data-label="適合座位">' + (m.note || "—") + '</td></tr>').join("");
    const lensRows = MODELS.filter((m) => m.lens && !MODELS.some((x) => x.id === m.lens.productId)).map((m) => '<tr><td data-label="機型"><b>' + m.lens.name + '</b><small>搭配 ' + m.name + '，數量有限</small></td>' +
      '<td data-label="日租金"><b>' + NT(m.lens.price) + '</b></td>' +
      '<td data-label="第 3 天起">依天數計</td><td data-label="押金">—</td>' +
      '<td data-label="適合座位">' + (m.note || "—") + '</td></tr>').join("");
    planBody.innerHTML = rows + lensRows;
  }

  /* ---------------- FAQ ---------------- */
  function faqItem(it) {
    return '<div class="faq-item"><button class="faq-q" type="button" aria-expanded="false">' + it.q +
      '<span class="pm">＋</span></button><div class="faq-a"><div>' + it.a + '</div></div></div>';
  }
  $$("[data-faq]").forEach((box) => {
    const limit = Number(box.dataset.faq) || 99;
    box.innerHTML = FAQ.slice(0, limit).map(faqItem).join("");
  });

  /* ---------------- accordions ---------------- */
  $$(".faq-item").forEach((item) => {
    const q = $(".faq-q", item);
    const a = $(".faq-a", item);
    if (!q || !a) return;
    q.addEventListener("click", () => {
      const open = item.classList.toggle("open");
      q.setAttribute("aria-expanded", open ? "true" : "false");
      a.style.maxHeight = open ? a.scrollHeight + "px" : "0px";
    });
  });

  window.NO9 = { NT, fmtDate, fmtShort, addDays, dateKey, DB, toast, copyText, MODELS, COUPONS, FAQ, normalizePhone };

  /* =========================================================
     Booking wizard
     ========================================================= */
  applyContent();

  /* 雲端庫存：抓 180 天的預約狀態，失敗就用本機資料 */
  const API = "/api/orders";
  function refreshRemoteStock() {
    const from = dateKey(TODAY);
    const to = dateKey(addDays(TODAY, 180));
    return fetch(API + "?action=stock&start=" + from + "&end=" + to, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!d || !d.ok) return false;
        window.NO9_REMOTE = { reserved: d.reserved || {}, manual: d.manual || {} };
        return true;
      })
      .catch(() => false);
  }

  /* 送出失敗時先暫存在這台裝置，下次開頁面自動補送（顧客不會看到任何錯誤文字） */
  const PENDING = "no9_pending_orders_v1";
  function pendingList() { try { return JSON.parse(localStorage.getItem(PENDING) || "[]"); } catch (e) { return []; } }
  function pendingSave(list) { try { localStorage.setItem(PENDING, JSON.stringify(list.slice(0, 40))); } catch (e) {} }
  function pendingAdd(order) {
    const list = pendingList().filter((o) => o.code !== order.code);
    list.unshift(order);
    pendingSave(list);
  }
  function pendingDrop(code) {
    pendingSave(pendingList().filter((o) => o.code !== code));
  }
  function localMarkSynced(rec) {
    try {
      const list = DB.orders();
      const i = list.findIndex((o) => o.code === rec.code);
      if (i > -1) {
        delete list[i].offline;
        list[i].status = list[i].status || rec.status || "待付訂金";
        list[i].synced = true;
        localStorage.setItem(DB.key, JSON.stringify(list));
      }
    } catch (e) {}
  }
  async function flushPending() {
    const list = pendingList();
    if (!list.length) return 0;
    let done = 0;
    const left = [];
    for (const o of list) {
      try {
        const res = await fetch(API + "?action=create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order: o, capacity: capacityMap() })
        });
        const d = await res.json();
        if (d && d.ok) { done++; localMarkSynced(o); }
        else if (res.status === 409 || res.status === 400) { /* 檔期已滿或資料不完整，不再重送 */ }
        else left.push(o);
      } catch (e) { left.push(o); }
    }
    pendingSave(left);
    return done;
  }

  const wizard = $("#booking");
  if (!wizard) return;

  const state = {
    step: 1,
    start: null,
    end: null,
    awaitingEnd: false,
    month: new Date(TODAY.getFullYear(), TODAY.getMonth(), 1),
    model: null,
    lens: false,
    battery: false,
    phone: "",
    checked: false,
    name: "",
    line: "",
    email: "",
    pickup: "meet",
    terms: false,
    coupon: "",
    couponOff: 0,
    member: false
  };
  const maxDate = addDays(TODAY, 180);

  function days() {
    if (!state.start || !state.end) return 0;
    return Math.round((state.end - state.start) / 86400000) + 1;
  }
  function model() { return MODELS.find((m) => m.id === state.model) || null; }
  function capacityMap() {
    const out = {};
    MODELS.forEach((x) => { out[x.id] = Number(x.capacity || 0); });
    return out;
  }
  function lensOf(m) {
    if (!m || !m.lens) return null;
    let price = Number(m.lens.price || 0);
    if (m.lens.productId) {
      const p = MODELS.find((x) => x.id === m.lens.productId);
      if (p) price = Number(p.price || 0);
    }
    return { name: m.lens.name, price: price, productId: m.lens.productId || "" };
  }
  function lensStock(m) {
    const L = lensOf(m);
    if (!L || !L.productId || !state.start || !state.end) return 99;
    const d = days();
    return Math.min.apply(null, Array.from({ length: d }, (_, i) => stockOf(L.productId, dateKey(addDays(state.start, i)))).concat([99]));
  }
  function calc() {
    const m = model();
    const d = days();
    if (!m || d < 2) return { rent: 0, base: 0, lens: 0, battery: 0, deposit: 0, shipping: 0, total: 0, due: 0, balance: 0, days: d };
    const base = d <= 2 ? m.price * d : m.price * 2 + m.price3 * (d - 2);
    const lens = state.lens && lensOf(m) ? lensOf(m).price * d : 0;
    const battery = state.battery ? 50 * d : 0;
    const rent = base + lens + battery;
    const deposit = Math.round(m.deposit);
    const shipping = state.pickup === "post" ? Number(CT.shippingFee || CFG.shippingFee || 250) : 0;
    const total = rent + deposit + shipping - state.couponOff;
    const due = Math.min(CFG.depositNow || 500, total);
    return { rent, base, lens, battery, deposit, shipping, total, due, balance: total - due, days: d };
  }

  /* ---------------- step nav ---------------- */
  const stepEls = $$(".step");
  function go(step, scroll) {
    state.step = step;
    $$(".panel").forEach((p) => { p.hidden = Number(p.dataset.step) !== step; });
    stepEls.forEach((el, i) => {
      const n = i + 1;
      el.classList.toggle("active", n === step);
      el.classList.toggle("done", n < step);
      el.setAttribute("aria-current", n === step ? "step" : "false");
    });
    renderTicket();
    if (scroll !== false) {
      const sec = $("#booking");
      const y = sec.getBoundingClientRect().top + window.pageYOffset - 74;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  }

  $$("[data-back]").forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.back))));

  /* ---------------- calendar ---------------- */
  const calGrid = $("#calGrid");
  const calLabel = $("#calLabel");
  function renderCal() {
    if (!calGrid) return;
    const y = state.month.getFullYear();
    const m = state.month.getMonth();
    calLabel.textContent = y + " 年 " + (m + 1) + " 月";
    $("#calPrev").disabled = state.month <= new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
    $("#calNext").disabled = state.month >= new Date(TODAY.getFullYear(), TODAY.getMonth() + 5, 1);

    const frag = document.createDocumentFragment();
    ["日", "一", "二", "三", "四", "五", "六"].forEach((d) => {
      const el = document.createElement("div"); el.className = "cal-dow"; el.textContent = d; frag.appendChild(el);
    });
    const first = new Date(y, m, 1).getDay();
    const total = new Date(y, m + 1, 0).getDate();
    for (let i = 0; i < first; i++) {
      const blank = document.createElement("div"); blank.setAttribute("aria-hidden", "true"); frag.appendChild(blank);
    }
    for (let d = 1; d <= total; d++) {
      const date = new Date(y, m, d);
      const key = dateKey(date);
      const st = availability(key);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      btn.dataset.date = key;
      btn.dataset.s = st;
      const isPast = date < TODAY;
      if (isPast) btn.disabled = true;
      if (date.getTime() === TODAY.getTime()) btn.classList.add("today");
      if (isPast) btn.classList.add("past");
      if (state.start && state.end) {
        if (date > state.start && date < state.end) btn.classList.add("in-range");
        if (date.getTime() === state.start.getTime()) btn.classList.add("range-start");
        if (date.getTime() === state.end.getTime()) btn.classList.add("range-end");
      } else if (state.start && date.getTime() === state.start.getTime()) {
        btn.classList.add("range-start", "range-end");
      }
      btn.innerHTML = '<span class="num">' + d + '</span><i class="dot"></i>';
      const label = { ok: "可預約", few: "剩餘少量", full: "已額滿" }[st];
      btn.setAttribute("aria-label", fmtDate(date) + "，" + label);
      btn.setAttribute("aria-pressed", state.start && date >= state.start && state.end && date <= state.end ? "true" : "false");
      btn.addEventListener("click", () => pick(date));
      frag.appendChild(btn);
    }
    calGrid.innerHTML = "";
    calGrid.appendChild(frag);
    renderCalSide();
  }

  function pick(date) {
    if (!state.start || !state.awaitingEnd) {
      state.start = date;
      state.end = addDays(date, 1);
      state.awaitingEnd = true;
    } else if (date <= state.start) {
      state.start = date;
      state.end = addDays(date, 1);
      state.awaitingEnd = true;
    } else {
      state.end = date;
      state.awaitingEnd = false;
    }
    if (state.end > maxDate) state.end = maxDate;
    if (state.end <= state.start) state.end = addDays(state.start, 1);
    renderCal();
    renderTicket();
    updateNext1();
  }

  function renderCalSide() {
    const box = $("#calSide");
    if (!box) return;
    if (!state.start || !state.end) {
      box.innerHTML = '<div class="k">YOUR DATES</div><p class="empty">點一下開始日，再點結束日<br>最少租借兩天</p>';
      return;
    }
    const d = days();
    box.innerHTML =
      '<div class="k">YOUR DATES</div>' +
      '<div class="row"><span>租借</span><b>' + fmtShort(state.start) + ' – ' + fmtShort(state.end) + '</b></div>' +
      '<div class="row"><span>取機</span><b>' + fmtShort(addDays(state.start, -1)) + ' 20:00 後</b></div>' +
      '<div class="row"><span>還機</span><b>' + fmtShort(addDays(state.end, 1)) + ' 20:00 前</b></div>' +
      '<div class="total"><span>共 ' + d + ' 天</span><b>' + (model() ? NT(calc().base) : "待選機型") + '</b></div>';
  }

  function updateNext1() { const b = $("#next1"); if (b) b.disabled = !(state.start && state.end && !state.awaitingEnd); }

  $("#calPrev").addEventListener("click", () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() - 1, 1); renderCal(); });
  $("#calNext").addEventListener("click", () => { state.month = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 1); renderCal(); });
  $("#next1").addEventListener("click", () => { if (!state.start) return; go(2); renderModels(); });

  /* ---------------- models ---------------- */
  const phoneSvg = '<svg width="34" height="92" viewBox="0 0 34 92" fill="none" aria-hidden="true"><rect x="1.5" y="1.5" width="31" height="89" rx="7" stroke="#EADFC8" stroke-opacity=".75"/><rect x="5" y="7" width="24" height="72" rx="3" fill="#223A3F"/><circle cx="12" cy="21" r="3.4" fill="#C3954A" opacity=".9"/><circle cx="20" cy="21" r="3.4" fill="#C3954A" opacity=".55"/><circle cx="16" cy="31" r="3.4" fill="#EADFC8" opacity=".55"/><rect x="12" y="84" width="10" height="1.6" rx=".8" fill="#EADFC8" opacity=".6"/></svg>';

  function renderModels() {
    const wrap = $("#models");
    if (!wrap) return;
    const d = days();
    wrap.innerHTML = MODELS.map((m) => {
      const stock = Math.min.apply(null, Array.from({ length: d }, (_, i) => stockOf(m.id, dateKey(addDays(state.start, i)))).concat([99]));
      const sold = stock < 1;
      const base = d <= 2 ? m.price * d : m.price * 2 + m.price3 * (d - 2);
      const sel = state.model === m.id;
      return (
        '<article class="model ' + (sel ? "sel " : "") + (sold ? "sold" : "") + '" data-id="' + m.id + '" tabindex="0" role="button" aria-pressed="' + sel + '" aria-disabled="' + sold + '">' +
          '<div class="model-art">' + (m.image ? '<img src="' + m.image + '" alt="' + m.name + '">' : phoneSvg) + '</div>' +
          '<div class="model-info">' +
            '<h4>' + m.name + ' <span class="badge ' + (sold ? "full" : stock === 1 ? "few" : "ok") + '">' + (sold ? "此檔期已滿" : "可預約") + '</span></h4>' +
            '<div class="spec">' + m.spec + '</div>' +
            '<div class="price"><b>' + NT(m.price) + '</b> / 天 <span class="n3">' + (m.price3 === m.price ? '· 依天數計' : '· 第 3 天起 ' + NT(m.price3)) + '</span></div>' +
            '<div class="dep">押金 ' + (Number(m.deposit) === 0 ? "-" : NT(m.deposit)) + (m.note ? ' · ' + m.note : '') + '</div>' +
          '</div>' +
          '<div class="model-side">' +
            '<div class="calc tnum">' + (m.price3 === m.price || d <= 2 ? NT(m.price) + ' × ' + d + ' 天' : NT(m.price) + ' × 2 天 ＋ ' + NT(m.price3) + ' × ' + (d - 2) + ' 天') + ' = <b>' + NT(base) + '</b></div>' +
            '<div class="pick">' + (sold ? "額滿" : sel ? "✓ 已選擇" : "選擇此機型") + '</div>' +
          '</div>' +
        '</article>'
      );
    }).join("");

    $$(".model", wrap).forEach((el) => {
      const m = MODELS.find((x) => x.id === el.dataset.id);
      const sold = el.classList.contains("sold");
      const act = () => {
        if (sold) { toast("這個檔期已經滿了，換一支或改日期都可以"); return; }
        state.model = m.id;
        if (!m.lens) state.lens = false;
        renderModels(); renderAddons(); renderTicket(); updateNext2();
      };
      el.addEventListener("click", act);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
    });
  }

  function renderAddons() {
    const wrap = $("#addons");
    const m = model();
    if (!wrap || !m) return;
    const d = days();
    let html = "";
    const L = lensOf(m);
    if (L && m.id !== L.productId) {
      const ls = lensStock(m);
      const out = ls < 1;
      if (out) state.lens = false;
      html += '<div class="addon ' + (state.lens ? "on" : "") + (out ? " sold" : "") + '" data-add="lens">' +
        '<div class="ic">◉</div><div class="txt"><b>' + L.name + '</b><span>' + (out ? "此檔期已被借出，改期或單獨預約鏡頭" : "搭配 " + m.name + " 加購 · 山頂也能拍到表情") + '</span></div>' +
        '<div class="p tnum">' + NT(L.price) + ' / 天<br><span class="muted small">' + NT(L.price * d) + ' / ' + d + ' 天</span></div>' +
        '<button type="button" class="tog"' + (out ? " disabled" : "") + '>' + (out ? "此檔期無鏡頭" : state.lens ? "已加購" : "加購") + '</button></div>';
    }
    html += ACCESSORIES.map((a) =>
      '<div class="addon ' + (state.battery ? "on" : "") + '" data-add="battery">' +
      '<div class="ic">▮</div><div class="txt"><b>' + a.name + '</b><span>' + a.desc + '</span></div>' +
      '<div class="p tnum">' + NT(a.price) + ' / 天<br><span class="muted small">' + NT(a.price * d) + ' / ' + d + ' 天</span></div>' +
      '<button type="button" class="tog">' + (state.battery ? "已加購" : "加購") + '</button></div>'
    ).join("");
    wrap.innerHTML = html;
    $$("[data-add]", wrap).forEach((el) => {
      el.addEventListener("click", () => {
        if (el.dataset.add === "lens") { if (lensStock(m) < 1) return; state.lens = !state.lens; }
        if (el.dataset.add === "battery") state.battery = !state.battery;
        renderAddons(); renderTicket();
      });
    });
  }

  function updateNext2() { const b = $("#next2"); if (b) b.disabled = !state.model; }
  $("#next2").addEventListener("click", () => { if (!state.model) return; go(3); });

  /* ---------------- identity ---------------- */
  const idInput = $("#idPhone");
  const idResult = $("#idResult");
  $("#idCheck").addEventListener("click", () => {
    const p = normalizePhone(idInput.value);
    if (p.length < 9) { idInput.classList.add("err"); toast("請填寫 9 到 10 碼的手機號碼"); return; }
    idInput.classList.remove("err");
    state.phone = p;
    state.member = DB.isMember(p);
    state.checked = true;
    idResult.classList.add("show");
    idResult.innerHTML =
      '<div class="who"><span class="badge ' + (state.member ? "ok" : "few") + '">' + (state.member ? "舊客" : "新朋友") + '</span><b>' + p.replace(/(\d{4})(\d{3})(\d{3})/, "$1-$2-$3") + '</b></div>' +
      (state.member
        ? '<p>歡迎回來，可選擇郵寄到府，押金依品項收取</p><div class="perk">黑貓郵寄到府（運費 NT$250）</div>'
        : '<p>第一次來沒關係，現場面交約 10 分鐘完成一次租借並歸還後，下次即可選擇郵寄服務</p><div class="perk">捷運中山站一號出口面交</div><div class="perk">完成租借後自動累積舊客資格</div>');
    $("#idLabel").textContent = "重新確認";
    $("#next3").disabled = false;
    renderTicket();
  });
  idInput.addEventListener("input", () => {
    idInput.classList.remove("err");
    const p = normalizePhone(idInput.value);
    if (state.checked && p !== state.phone) {
      state.checked = false; state.member = false;
      idResult.classList.remove("show");
      $("#idLabel").textContent = "確認";
      $("#next3").disabled = true;
      renderTicket();
    }
  });
  $("#next3").addEventListener("click", () => {
    if (!state.checked) return;
    $("#formPhone").value = state.phone.replace(/(\d{4})(\d{3})(\d{3})/, "$1-$2-$3");
    const postBtn = $('[data-pickup="post"]');
    if (postBtn) postBtn.disabled = !state.member;
    go(4);
  });

  /* ---------------- form ---------------- */
  $$("[data-pickup]").forEach((b) => {
    b.addEventListener("click", () => {
      if (b.disabled) return;
      state.pickup = b.dataset.pickup;
      $$("[data-pickup]").forEach((x) => x.classList.toggle("on", x === b));
      renderTicket();
    });
  });
  $("#next4").addEventListener("click", () => {
    const name = $("#fName").value.trim();
    const line = $("#fLine").value.trim();
    const email = $("#fEmail").value.trim();
    let bad = false;
    [["#fName", name.length >= 2], ["#fLine", line.length >= 1], ["#fEmail", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)]].forEach(([sel, ok]) => {
      $(sel).classList.toggle("err", !ok);
      if (!ok) bad = true;
    });
    if (bad) { toast("請把姓名、LINE 名稱與電子信箱填完整"); return; }
    state.name = name; state.line = line; state.email = email;
    go(5);
  });

  /* ---------------- terms ---------------- */
  $("#agree").addEventListener("change", (e) => {
    state.terms = e.target.checked;
    $("#next5").disabled = !state.terms;
  });
  $("#next5").addEventListener("click", () => { if (!state.terms) return; renderSummary(); go(6); });

  /* ---------------- summary ---------------- */
  function renderSummary() {
    const m = model(); const c = calc();
    if (!m) return;
    const rows = [
      ["取機時間", fmtDate(addDays(state.start, -1)) + " 20:00 後"],
      ["租借期間", fmtDate(state.start) + " – " + fmtDate(state.end) + "（" + c.days + " 天）"],
      ["還機時間", fmtDate(addDays(state.end, 1)) + " 20:00 前"],
      ["手機型號", m.name + (state.lens && lensOf(m) ? " ＋ " + lensOf(m).name : "")],
      ["租金", NT(m.price) + " × 2 天" + (c.days > 2 ? " ＋ " + NT(m.price3) + " × " + (c.days - 2) + " 天" : "") + " = " + NT(c.base)],
      ["配件", c.lens + c.battery > 0 ? NT(c.lens + c.battery) : "無"],
      ["押金", (Number(c.deposit) === 0 ? "-" : NT(c.deposit))],
      ["取機方式", pickupLabel(state.pickup)],
      ["優惠折抵", state.couponOff > 0 ? "－ " + NT(state.couponOff) + "（" + state.coupon + "）" : "未使用"]
    ];
    $("#sumList").innerHTML = rows.map((r) => '<div class="sum-row"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join("");
    $("#sumTotal").textContent = NT(c.total);
    $("#sumDue").textContent = NT(c.due);
    $("#sumBalance").textContent = NT(c.balance);
  }

  $("#applyCoupon").addEventListener("click", () => {
    const code = $("#couponInput").value.trim().toUpperCase();
    if (!code) { toast("請輸入優惠碼"); return; }
    const found = (COUPONS || []).find((x) => String(x.code).toUpperCase() === code);
    if (!found) { toast("找不到這個優惠碼"); return; }
    const off = Number(String(found.off).replace(/[^0-9]/g, "")) || 0;
    if (!off) { toast("這張優惠券沒有折抵金額"); return; }
    state.coupon = code; state.couponOff = off;
    $("#couponMsg").textContent = "已套用 " + code + "，折抵 " + NT(off);
    $("#couponMsg").style.color = "#3F6049";
    renderSummary(); renderTicket(); toast("優惠已套用");
  });

  /* ---------------- ticket ---------------- */
  function renderTicket() {
    const box = $("#ticketBody");
    if (!box) return;
    const m = model(); const c = calc();
    if (!state.start) {
      box.innerHTML = '<div class="t-row"><span>租期</span><b>尚未選擇</b></div>' +
        '<div class="t-row"><span>機型</span><b>尚未選擇</b></div>' +
        '<div class="foot"><span>TOTAL</span><b>—</b></div>';
      return;
    }
    box.innerHTML =
      '<div class="t-row"><span>租期</span><b>' + fmtShort(state.start) + ' – ' + fmtShort(state.end) + ' · ' + c.days + ' 天</b></div>' +
      '<div class="t-row"><span>取機</span><b>' + fmtShort(addDays(state.start, -1)) + ' 20:00 後</b></div>' +
      '<div class="t-row"><span>機型</span><b>' + (m ? m.name : "尚未選擇") + '</b></div>' +
      '<div class="t-row"><span>配件</span><b>' + (state.lens || state.battery ? [state.lens && m && m.lens ? "增距鏡" : "", state.battery ? "電池組" : ""].filter(Boolean).join("、") : "無") + '</b></div>' +
      '<div class="t-row"><span>押金</span><b>' + (m ? (Number(c.deposit) === 0 ? "-" : NT(c.deposit)) : "—") + '</b></div>' +
      '<div class="foot"><span>TOTAL</span><b>' + (m ? NT(c.total) : "—") + '</b></div>';
  }

  /* ---------------- submit ---------------- */
  $("#submitOrder").addEventListener("click", async () => {
    const m = model(); const c = calc();
    if (!m || !state.start) return;
    const now = new Date();
    const ymd = String(now.getFullYear()).slice(2) + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0");
    const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
    let order = {
      code: "NR" + ymd + "-" + rnd,
      created: now.toISOString(),
      phone: state.phone,
      name: state.name,
      line: state.line,
      email: state.email,
      modelId: m.id,
      modelName: m.name,
      start: dateKey(state.start),
      end: dateKey(state.end),
      days: c.days,
      lens: state.lens && lensOf(m) ? lensOf(m).name : "",
      battery: state.battery,
      pickup: state.pickup,
      rent: c.rent,
      deposit: c.deposit,
      shipping: c.shipping,
      coupon: state.coupon,
      couponOff: state.couponOff,
      total: c.total,
      due: c.due,
      balance: c.balance,
      status: "待付訂金"
    };
    /* 送到雲端，讓後台與其他裝置都看得到 */
    const submitBtn = $("#submitOrder");
    submitBtn.disabled = true;
    try {
      const res = await fetch("/api/orders?action=create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: order, capacity: capacityMap() })
      });
      const data = await res.json();
      if (data && data.ok && data.order) {
        order = data.order;
      } else if (res.status === 409) {
        toast(data.message || "這個檔期已被預約，請換日期");
        submitBtn.disabled = false;
        return;
      } else {
        order.offline = true;
      }
    } catch (e) {
      order.offline = true;
    }
    if (order.offline) pendingAdd(order);
    DB.save(order);
    DB.addMember(state.phone);
    if (CFG.orderWebhook) {
      try {
        fetch(CFG.orderWebhook, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(order) });
      } catch (e) {}
    }
    const panel = $('[data-step="6"]');
    panel.querySelector(".panel-head").style.display = "none";
    const bankHTML =
      '<div class="bank">' +
        '<div class="bank-head"><b>匯款資訊</b><span>TRANSFER · 24H</span></div>' +
        '<div class="bank-row"><span class="k">銀行</span><span class="v">' + BANK.bank + '</span><button class="bank-copy" type="button" data-copy="' + BANK.bank + '">複製</button></div>' +
        '<div class="bank-row"><span class="k">帳號</span><span class="v mono">' + BANK.acct + '</span><button class="bank-copy" type="button" data-copy="' + BANK.acct + '">複製</button></div>' +
        '<div class="bank-row"><span class="k">戶名</span><span class="v">' + BANK.name + '</span></div>' +
        '<div class="bank-row"><span class="k">匯款金額</span><span class="v">' + NT(order.due) + '</span><button class="bank-copy" type="button" data-copy="' + order.due + '">複製</button></div>' +
        '<div class="bank-note">轉帳時請在備註填寫訂單碼，戶名為個資遮蔽、以帳號為準。跨行手續費依匯款銀行規定。</div>' +
      '</div>';
    panel.querySelector(".panel-body").innerHTML =
      '<div class="success">' +
        '<div class="seal">✓</div>' +
        '<h3>預約已送出</h3>' +
        '<p class="sub">我們保留手機 24 小時請在期限內完成訂金匯款，並把訂單碼傳到官方 LINE</p>' +
        '<div class="code-box"><span>ORDER CODE</span><b>' + order.code + '</b></div>' +
        '<div class="success-actions">' +
          '<button class="btn btn-sm" type="button" id="copyOrder">複製訂單資訊</button>' +
          '<a class="btn btn-sm btn-line" href="' + (CFG.lineUrl || "#") + '" target="_blank" rel="noopener">加 LINE 回傳截圖</a>' +
          '<a class="btn btn-sm btn-line" href="order.html">查詢訂單</a>' +
        '</div>' +
        bankHTML +
        '<ol class="next-steps">' +
          '<li><span class="n">01</span><span>24 小時內匯款訂金 <b>' + NT(order.due) + '</b> 至上方台新銀行帳戶，備註填訂單碼 <b>' + order.code + '</b>。</span></li>' +
          '<li><span class="n">02</span><span>把匯款截圖與訂單碼傳到官方 LINE，小編會回覆「已保留」。</span></li>' +
          '<li><span class="n">03</span><span>小編確認後會與你約定取機時間（取件方式：' + pickupLabel(order.pickup) + '）；取機當日結清尾款 <b>' + NT(order.balance) + '</b>。</span></li>' +
        '</ol>' +
        '<p class="small muted" style="margin-top:16px">小編收到後會在 LINE 與你確認這筆預約，記得把匯款截圖傳給我們。</p>' +
      '</div>';
    panel.querySelector(".panel-foot").style.display = "none";
    panel.querySelectorAll(".bank-copy").forEach((b) => {
      b.addEventListener("click", () => copyText(b.dataset.copy, "已複製：" + b.dataset.copy));
    });
    $("#copyOrder").addEventListener("click", () => {
      const txt = "【玖號追星日常 預約】\n訂單碼：" + order.code + "\n機型：" + order.modelName + "\n租期：" + order.start + " ~ " + order.end + "（" + order.days + " 天）\n取件方式：" + pickupLabel(order.pickup) + "\n應付總額：NT$" + order.total + "\n訂金：NT$" + order.due + "\n尾款：NT$" + order.balance + "\n姓名：" + order.name + "\n\n【匯款資訊】\n" + BANK.bank + "\n帳號 " + BANK.acct + "\n戶名 " + BANK.name + "\n（備註請填訂單碼）";
      copyText(txt, "訂單資訊已複製，貼到 LINE 即可");
    });
    stepEls.forEach((el) => { el.classList.add("done"); el.classList.remove("active"); });
    renderTicket();
  });

  /* ---------------- init ---------------- */
  renderCal();
  renderTicket();
  flushPending();
  refreshRemoteStock().then((ok) => {
    if (!ok) return;
    renderCal();
    if (state.start) { renderModels(); renderAddons(); }
  });
  updateNext1();
  updateNext2();
  go(1, false);

  const preCoupon = new URLSearchParams(location.search).get("coupon");
  if (preCoupon) {
    const ci = $("#couponInput");
    if (ci) ci.value = preCoupon.toUpperCase();
  }

})();
