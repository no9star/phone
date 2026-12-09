(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const KEY = "no9_content_v1";
  const D = JSON.parse(JSON.stringify(window.SITE_CONTENT || {}));
  if (!Array.isArray(D.models)) D.models = [];
  if (!Array.isArray(D.faq)) D.faq = [];
  if (!Array.isArray(D.coupons)) D.coupons = [];
  if (!D.stock || typeof D.stock !== "object") D.stock = {};
  const msg = (t) => { $("#msg").textContent = t; };

  /* ---------- 管理密碼 ---------- */
  const CODE = "0909";
  const lockEl = document.getElementById("lock");
  function unlock() {
    if (lockEl) lockEl.remove();
    document.body.classList.remove("locked");
  }
  if (lockEl) {
    if (sessionStorage.getItem("no9_admin_ok") === "1") {
      unlock();
    } else {
      const go = () => {
        const v = ($("#lockCode").value || "").trim();
        if (v === CODE) { sessionStorage.setItem("no9_admin_ok", "1"); unlock(); }
        else { $("#lockErr").textContent = "密碼不對，再試一次"; $("#lockCode").value = ""; }
      };
      $("#lockGo").addEventListener("click", go);
      $("#lockCode").addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
      setTimeout(() => { const el = $("#lockCode"); if (el) el.focus(); }, 300);
    }
  }

  /* tabs */
  $$("#tabs button").forEach((b) => b.addEventListener("click", () => {
    $$("#tabs button").forEach((x) => x.classList.toggle("on", x === b));
    $$("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab; });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }));

  /* basic + texts */
  $$("[data-k]").forEach((el) => {
    const k = el.dataset.k;
    el.value = D[k] === undefined ? "" : D[k];
    el.addEventListener("input", () => { D[k] = el.type === "number" ? Number(el.value) : el.value; msg("有未儲存的修改"); });
  });

  /* ---------- models ---------- */
  const modelList = $("#modelList");
  function renderModels() {
    modelList.innerHTML = D.models.map((m, i) =>
      '<div class="row-card" data-mi="' + i + '">' +
        '<div class="row-head"><b>機型 ' + (i + 1) + '</b><button class="mini del" type="button" data-del-model="' + i + '">刪除</button></div>' +
        '<div class="m-thumb">' +
          '<img class="thumb" src="' + (m.image || "assets/img/hero-sky.jpg") + '" alt="">' +
          '<div class="f" style="flex:1;margin:0"><label>機型圖片</label><input type="file" accept="image/*" data-img="' + i + '"><span class="hint">未上傳時使用預設插圖</span></div>' +
        '</div>' +
        '<div class="grid2" style="margin-top:12px">' +
          '<div class="f"><label>名稱</label><input data-mf="name" data-i="' + i + '" value="' + esc(m.name) + '"></div>' +
          '<div class="f"><label>品牌</label><input data-mf="brand" data-i="' + i + '" value="' + esc(m.brand || "") + '"></div>' +
          '<div class="f" style="grid-column:1/-1"><label>規格描述</label><input data-mf="spec" data-i="' + i + '" value="' + esc(m.spec || "") + '"></div>' +
          '<div class="f"><label>日租金</label><input type="number" data-mf="price" data-i="' + i + '" value="' + (m.price || 0) + '"></div>' +
          '<div class="f"><label>第 3 天起日租金</label><input type="number" data-mf="price3" data-i="' + i + '" value="' + (m.price3 || 0) + '"></div>' +
          '<div class="f"><label>押金</label><input type="number" data-mf="deposit" data-i="' + i + '" value="' + (m.deposit || 0) + '"></div>' +
          '<div class="f"><label>庫存台數</label><input type="number" data-mf="capacity" data-i="' + i + '" value="' + (m.capacity || 0) + '"></div>' +
          '<div class="f" style="grid-column:1/-1"><label>適合座位／短句</label><input data-mf="note" data-i="' + i + '" value="' + esc(m.note || "") + '"></div>' +
          '<div class="f"><label>增距鏡名稱（可留空）</label><input data-mf="lensName" data-i="' + i + '" value="' + esc(m.lens ? m.lens.name : "") + '"></div>' +
          '<div class="f"><label>增距鏡日租金</label><input type="number" data-mf="lensPrice" data-i="' + i + '" value="' + (m.lens ? m.lens.price : 0) + '"></div>' +
        '</div>' +
      '</div>'
    ).join("");
    bindModels();
  }
  function esc(v) { return String(v == null ? "" : v).replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  function bindModels() {
    $$("[data-mf]").forEach((el) => el.addEventListener("input", () => {
      const m = D.models[Number(el.dataset.i)];
      const f = el.dataset.mf;
      if (f === "lensName") { m.lens = m.lens || { name: "", price: 0 }; m.lens.name = el.value; if (!el.value) m.lens = null; }
      else if (f === "lensPrice") {
        if (m.lens) {
          m.lens.price = Number(el.value);
          if (m.lens.productId) {
            const prod = D.models.find((x) => x.id === m.lens.productId);
            if (prod) prod.price = Number(el.value);
          }
        }
      }
      else if (["price", "price3", "deposit", "capacity"].includes(f)) m[f] = Number(el.value);
      else m[f] = el.value;
      msg("有未儲存的修改");
    }));
    $$("[data-del-model]").forEach((b) => b.addEventListener("click", () => {
      if (!confirm("確定刪除這個機型？")) return;
      D.models.splice(Number(b.dataset.delModel), 1); renderModels(); renderStock(); msg("已刪除，記得儲存");
    }));
    $$("[data-img]").forEach((inp) => inp.addEventListener("change", () => {
      const file = inp.files && inp.files[0]; if (!file) return;
      const idx = Number(inp.dataset.img);
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const max = 700;
          const scale = Math.min(1, max / img.width);
          const cv = document.createElement("canvas");
          cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          D.models[idx].image = cv.toDataURL("image/jpeg", 0.82);
          renderModels(); msg("圖片已加入，記得儲存");
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }));
  }
  $("#addModel").addEventListener("click", () => {
    const id = "m" + Date.now().toString(36);
    D.models.push({ id: id, brand: "", name: "新機型", spec: "", price: 500, price3: 400, deposit: 3000, capacity: 1, note: "", image: "", lens: null });
    renderModels(); renderStock(); msg("已新增機型，記得儲存");
  });

  /* ---------- stock ---------- */
  const sel = $("#stockModel");
  function stockMap() { return (SERVER.ok && SERVER.manual) ? SERVER.manual : (D.stock || {}); }
  function renderStock() {
    if (!sel) return;
    sel.innerHTML = D.models.map((m) => '<option value="' + m.id + '">' + m.name + '</option>').join("");
    const map = stockMap();
    const entries = Object.keys(map).sort();
    $("#stockList").innerHTML = entries.length
      ? "手動設定：<br>" + entries.map((k) => '<code>' + k + '</code> = ' + map[k] + ' 台 <button class="mini del" type="button" data-del-stock="' + k + '">清除</button>').join("<br>")
      : "目前沒有手動設定，全部依「庫存台數 − 已預約」自動計算";
    $$("[data-del-stock]").forEach((b) => b.addEventListener("click", async () => {
      const key = b.dataset.delStock;
      if (SERVER.ok) {
        try {
          const r = await fetch(apiURL("stockClear"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keyName: key }) });
          const d = await r.json();
          if (d.ok) { SERVER.manual = d.manual; msg("已清除 " + key); renderStock(); return; }
        } catch (e) {}
      }
      delete D.stock[key]; renderStock(); msg("已清除，記得儲存");
    }));
  }
  $("#applyStock").addEventListener("click", async () => {
    const id = sel.value; const qty = Number($("#stockQty").value);
    const from = $("#stockFrom").value; const to = $("#stockTo").value || from;
    if (!id || !from) { msg("請選機型與開始日期"); return; }
    if (SERVER.ok) {
      try {
        const r = await fetch(apiURL("stockSet"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: id, qty: qty, from: from, to: to }) });
        const d = await r.json();
        if (d.ok) { SERVER.manual = d.manual; renderStock(); msg("已同步到雲端：" + from + " ~ " + to + " 設為 " + qty + " 台"); return; }
        msg(d.message || "同步失敗");
      } catch (e) { msg("同步失敗，先存本機"); }
    }
    const d0 = new Date(from + "T00:00:00"); const end = new Date(to + "T00:00:00");
    let n = 0;
    while (d0 <= end && n < 120) {
      const key = d0.getFullYear() + "-" + String(d0.getMonth() + 1).padStart(2, "0") + "-" + String(d0.getDate()).padStart(2, "0");
      D.stock[id + "|" + key] = qty;
      d0.setDate(d0.getDate() + 1); n++;
    }
    renderStock(); msg("已設定 " + n + " 天，記得儲存");
  });

  /* ---------- faq ---------- */
  function renderFaq() {
    $("#faqList").innerHTML = D.faq.map((f, i) =>
      '<div class="row-card" data-fi="' + i + '">' +
        '<div class="row-head"><b>問題 ' + (i + 1) + '</b><button class="mini del" type="button" data-del-faq="' + i + '">刪除</button></div>' +
        '<div class="f"><label>問題</label><input data-ff="q" data-i="' + i + '" value="' + esc(f.q) + '"></div>' +
        '<div class="f"><label>回答</label><textarea data-ff="a" data-i="' + i + '">' + esc(f.a) + '</textarea></div>' +
      '</div>'
    ).join("");
    $$("[data-ff]").forEach((el) => el.addEventListener("input", () => {
      D.faq[Number(el.dataset.i)][el.dataset.ff] = el.value; msg("有未儲存的修改");
    }));
    $$("[data-del-faq]").forEach((b) => b.addEventListener("click", () => {
      D.faq.splice(Number(b.dataset.delFaq), 1); renderFaq(); msg("已刪除，記得儲存");
    }));
  }
  $("#addFaq").addEventListener("click", () => { D.faq.push({ q: "新問題", a: "在這裡輸入回答" }); renderFaq(); msg("已新增，記得儲存"); });

  /* ---------- coupons ---------- */
  function renderCoupons() {
    $("#couponList").innerHTML = D.coupons.map((c, i) =>
      '<div class="row-card">' +
        '<div class="row-head"><b>優惠券 ' + (i + 1) + '</b><button class="mini del" type="button" data-del-coupon="' + i + '">刪除</button></div>' +
        '<div class="grid2">' +
          '<div class="f"><label>折扣碼</label><input data-cf="code" data-i="' + i + '" value="' + esc(c.code) + '"></div>' +
          '<div class="f"><label>標題</label><input data-cf="title" data-i="' + i + '" value="' + esc(c.title) + '"></div>' +
          '<div class="f"><label>折扣顯示</label><input data-cf="off" data-i="' + i + '" value="' + esc(c.off) + '"></div>' +
          '<div class="f"><label>說明</label><input data-cf="desc" data-i="' + i + '" value="' + esc(c.desc) + '"></div>' +
          '<div class="f" style="grid-column:1/-1"><label>使用規則</label><input data-cf="rule" data-i="' + i + '" value="' + esc(c.rule) + '"></div>' +
        '</div>' +
      '</div>'
    ).join("");
    $$("[data-cf]").forEach((el) => el.addEventListener("input", () => {
      D.coupons[Number(el.dataset.i)][el.dataset.cf] = el.value; msg("有未儲存的修改");
    }));
    $$("[data-del-coupon]").forEach((b) => b.addEventListener("click", () => {
      D.coupons.splice(Number(b.dataset.delCoupon), 1); renderCoupons(); msg("已刪除，記得儲存");
    }));
  }
  $("#addCoupon").addEventListener("click", () => {
    D.coupons.push({ code: "NEWCODE", title: "新優惠", off: "NT$100", desc: "", rule: "" });
    renderCoupons(); msg("已新增，記得儲存");
  });

  /* ---------- 演唱會視角 ---------- */
  function renderViewsEdit() {
    const box = $("#viewList");
    if (!Array.isArray(D.views)) D.views = [];
    if (!D.views.length) { box.innerHTML = '<p class="sub">還沒有任何視角，按下面新增</p>'; return; }
    box.innerHTML = D.views.map((v, i) =>
      '<div class="row-card">' +
        '<div class="row-head"><b>視角 ' + (i + 1) + '</b><button class="mini del" type="button" data-del-view="' + i + '">刪除</button></div>' +
        '<div class="grid2">' +
          '<div class="f"><label>場館</label><input data-vf="venue" data-i="' + i + '" value="' + esc(v.venue) + '"></div>' +
          '<div class="f"><label>座位區</label><input data-vf="seat" data-i="' + i + '" value="' + esc(v.seat) + '"></div>' +
          '<div class="f" style="grid-column:1/-1"><label>標題</label><input data-vf="title" data-i="' + i + '" value="' + esc(v.title) + '"></div>' +
          '<div class="f" style="grid-column:1/-1"><label>說明</label><textarea data-vf="desc" data-i="' + i + '">' + esc(v.desc) + '</textarea></div>' +
          '<div class="f"><label>使用的機型</label><input data-vf="model" data-i="' + i + '" value="' + esc(v.model) + '"></div>' +
          '<div class="f"><label>YouTube 網址</label><input data-vf="video" data-i="' + i + '" placeholder="https://www.youtube.com/watch?v=..." value="' + esc(v.video) + '"></div>' +
          '<div class="f" style="grid-column:1/-1"><label>自訂縮圖網址（可留空，會自動抓 YouTube 縮圖）</label><input data-vf="poster" data-i="' + i + '" value="' + esc(v.poster) + '"></div>' +
        '</div>' +
      '</div>'
    ).join("");
    $$("[data-vf]").forEach((el) => el.addEventListener("input", () => {
      D.views[Number(el.dataset.i)][el.dataset.vf] = el.value; msg("有未儲存的修改");
    }));
    $$("[data-del-view]").forEach((b) => b.addEventListener("click", () => {
      if (!confirm("刪除這個視角？")) return;
      D.views.splice(Number(b.dataset.delView), 1); renderViewsEdit(); msg("已刪除，記得儲存");
    }));
  }
  $("#addView").addEventListener("click", () => {
    D.views = D.views || [];
    D.views.push({ id: "v" + Date.now().toString(36), venue: "", seat: "", model: "", title: "新的視角", desc: "", video: "", poster: "" });
    renderViewsEdit(); msg("已新增，記得儲存");
  });

  /* ---------- 雲端訂單（自動同步） ---------- */
  let SYNC_KEY = localStorage.getItem("no9_sync_key") || "0909";
  const SERVER = { ok: false, orders: null, manual: null, msg: "尚未連線" };
  function apiURL(action, extra) {
    return "/api/orders?action=" + action + "&key=" + encodeURIComponent(SYNC_KEY) + (extra || "");
  }
  function fmtTime(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    const p = (n) => String(n).padStart(2, "0");
    return (d.getMonth() + 1) + "/" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  let FLUSHING = false;
  async function flushPendingAdmin() {
    if (FLUSHING || !SERVER.ok) return;
    let list = [];
    try { list = JSON.parse(localStorage.getItem("no9_pending_orders_v1") || "[]"); } catch (e) { return; }
    if (!list.length) return;
    FLUSHING = true;
    const capMap = {};
    (D.models || []).forEach((m) => { capMap[m.id] = Number(m.capacity || 0); });
    const left = [];
    let okCount = 0;
    for (const o of list) {
      try {
        const r = await fetch(apiURL("create"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: o, capacity: capMap }) });
        const d = await r.json();
        if (d && d.ok) {
          okCount++;
          const local = readOrders().filter((x) => x.code === (d.order && d.order.code));
          if (local.length && d.order.code !== o.code) {
            localStorage.setItem("no9_orders_v1", JSON.stringify(readOrders().map((x) => (x.code === o.code ? Object.assign({}, x, { code: d.order.code }) : x))));
          }
        } else if (r.status === 409 || r.status === 400) { /* 滿了或資料不全，放棄 */ }
        else left.push(o);
      } catch (e) { left.push(o); }
    }
    localStorage.setItem("no9_pending_orders_v1", JSON.stringify(left));
    FLUSHING = false;
    if (okCount) { msg("已補送 " + okCount + " 筆先前沒送出的訂單"); }
  }
  async function loadOrders(quiet) {
    const st = $("#syncState");
    if (!SERVER.orders) st.textContent = "讀取中…";
    try {
      const r = await fetch(apiURL("list"), { cache: "no-store" });
      const d = await r.json();
      if (d && d.ok) {
        SERVER.ok = true; SERVER.orders = d.orders || [];
        SERVER.msg = "已連線 · " + SERVER.orders.length + " 筆";
      } else {
        SERVER.ok = false;
        SERVER.msg = (d && d.reason === "NO_STORE") ? "未設定雲端資料庫" : ((d && d.message) || "連線失敗");
      }
    } catch (e) {
      SERVER.ok = false; SERVER.msg = "連線失敗，先看本機資料";
    }
    st.textContent = SERVER.msg;
    st.className = "syncstate" + (SERVER.ok ? "" : " bad");
    renderOrders();
    if (SERVER.ok) flushPendingAdmin();
    if (!quiet) msg(SERVER.ok ? "訂單已更新" : "雲端未連線，以下只有這台裝置的訂單");
  }
  const STATUSES = ["待付訂金", "已確認", "已取機", "已歸還", "已取消"];
  let ORDER_Q = "";
  let ORDER_F = "";
  function allOrders() {
    const serverList = SERVER.orders || [];
    const seen = {};
    serverList.forEach((o) => { seen[o.code] = 1; });
    const localOnly = readOrders().filter((o) => !seen[o.code]).map((o) => Object.assign({ local: true }, o));
    return serverList.concat(localOnly).sort((a, b) => String(b.created || "").localeCompare(String(a.created || "")));
  }
  function filteredOrders() {
    let rows = allOrders();
    const q = ORDER_Q.trim().toLowerCase();
    if (q) rows = rows.filter((o) => ((o.code || "") + " " + (o.name || "") + " " + (o.phone || "") + " " + (o.line || "")).toLowerCase().indexOf(q) > -1);
    if (ORDER_F) rows = rows.filter((o) => (o.status || "待付訂金") === ORDER_F);
    return rows;
  }
  function renderOrders() {
    const box = $("#ordersBox");
    if (!box) return;
    const rows = filteredOrders();
    const cnt = $("#orderCount");
    if (cnt) cnt.textContent = "共 " + rows.length + " 筆" + (SERVER.ok ? "" : "・雲端未連線，只顯示這台裝置的訂單");
    if (!rows.length) {
      box.innerHTML = '<p class="sub" style="margin-bottom:16px">' +
        (allOrders().length ? "沒有符合條件的訂單，換個關鍵字或把狀態篩選改成「全部狀態」。" : "還沒有訂單。顧客送出預約後會自動出現在這裡，按上方「重新整理訂單」可手動更新。") + '</p>';
      return;
    }
    box.innerHTML =
      '<div class="tw"><table class="orders"><thead><tr><th>建立</th><th>訂單</th><th>顧客</th><th>機型 / 租期</th><th>金額</th><th>狀態</th><th>操作</th></tr></thead><tbody>' +
      rows.map((o) =>
        '<tr data-code="' + esc(o.code) + '">' +
          '<td data-label="建立">' + fmtTime(o.created) + '<div style="font-size:10.5px;color:#878BA8">' + (o.local ? "本機" : "雲端") + '</div></td>' +
          '<td data-label="訂單"><span class="code">' + esc(o.code) + '</span>' + (o.coupon ? '<div class="pill">' + esc(o.coupon) + '</div>' : '') + '</td>' +
          '<td data-label="顧客"><b>' + esc(o.name || "—") + '</b><div style="font-size:11px;color:#6F7393">' + esc(o.phone || "") + (o.line ? " · " + esc(o.line) : "") + '</div></td>' +
          '<td data-label="機型 / 租期">' + esc(o.modelName || "") + (o.lens ? " ＋ 增距鏡" : "") + (o.battery ? " ＋ 電池" : "") + '<div style="font-size:11px;color:#6F7393">' + esc((o.start || "") + " → " + (o.end || "")) + ' · ' + (o.days || 0) + ' 天</div></td>' +
          '<td data-label="金額">' + money(o.total) + '<div style="font-size:11px;color:#6F7393">訂金 ' + money(o.due) + '</div></td>' +
          '<td data-label="狀態">' + (o.local
            ? '<span class="pill local">' + esc(o.status || "") + '（未同步）</span>'
            : '<select data-status="' + esc(o.code) + '">' + STATUSES.map((x) => '<option' + (x === o.status ? " selected" : "") + '>' + x + '</option>').join("") + '</select>') + '</td>' +
          '<td class="ops" data-label="操作">' +
            '<button class="mini edit" type="button" data-edit-order="' + esc(o.code) + '">編輯</button>' +
            '<button class="mini del" type="button" data-del-order="' + esc(o.code) + '">刪除</button>' +
          '</td>' +
        '</tr>'
      ).join("") + '</tbody></table></div>';
    $$("[data-status]").forEach((el) => el.addEventListener("change", async () => {
      const code = el.dataset.status;
      el.disabled = true;
      try {
        const r = await fetch(apiURL("status"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: code, status: el.value }) });
        const d = await r.json();
        if (!d.ok) throw new Error(d.message || "更新失敗");
        msg("已更新 " + code + " 為「" + el.value + "」，取消會自動釋放庫存");
        loadOrders(true);
      } catch (e) {
        msg("更新失敗：" + e.message);
        el.disabled = false;
      }
    }));
    $$("[data-edit-order]").forEach((b) => b.addEventListener("click", () => {
      const row = allOrders().filter((o) => o.code === b.dataset.editOrder)[0];
      if (row) openOrderEditor(row);
    }));
    $$("[data-del-order]").forEach((b) => b.addEventListener("click", async () => {
      const code = b.dataset.delOrder;
      const row = allOrders().filter((o) => o.code === code)[0] || {};
      if (!confirm("確定刪除 " + code + "？刪除後這筆佔用的庫存會釋放，無法復原。")) return;
      if (row.local) {
        localStorage.setItem("no9_orders_v1", JSON.stringify(readOrders().filter((o) => o.code !== code)));
        renderOrders(); msg("已刪除本機訂單 " + code);
        return;
      }
      try {
        const r = await fetch(apiURL("remove"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: code }) });
        const d = await r.json();
        if (!d.ok) throw new Error(d.message || "刪除失敗");
        msg("已刪除 " + code);
        loadOrders(true);
      } catch (e) { msg("刪除失敗：" + e.message); }
    }));
  }

  /* ---------- 訂單編輯 ---------- */
  function daysBetween(a, b) {
    if (!a || !b) return 0;
    const d1 = new Date(a + "T00:00:00"), d2 = new Date(b + "T00:00:00");
    if (isNaN(d1) || isNaN(d2)) return 0;
    return Math.round((d2 - d1) / 86400000) + 1;
  }
  function couponOffOf(code) {
    const list = (window.SITE_CONTENT && window.SITE_CONTENT.coupons) || [];
    const hit = list.filter((c) => String(c.code || "").toUpperCase() === String(code || "").toUpperCase())[0];
    if (!hit) return 0;
    return Number(String(hit.off || "").replace(/[^0-9]/g, "")) || 0;
  }
  function todayISO(offset) {
    const d = new Date();
    if (offset) d.setDate(d.getDate() + offset);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function resetFilters() {
    ORDER_Q = ""; ORDER_F = "";
    const q = $("#orderSearch"); if (q) q.value = "";
    const f2 = $("#orderFilter"); if (f2) f2.value = "";
  }
  function newOrderDraft() {
    const m = (D.models || [])[0] || {};
    return {
      status: "待付訂金", name: "", phone: "", line: "", email: "",
      modelId: m.id || "", modelName: m.name || "",
      start: todayISO(0), end: todayISO(1), days: 2,
      lens: false, battery: false, pickup: "meet",
      rent: 0, deposit: 0, shipping: 0, total: 0, due: 0, balance: 0,
      coupon: "", couponOff: 0, note: ""
    };
  }
  function openOrderEditor(o, isNew) {
    const models = Array.isArray(D.models) ? D.models : [];
    const opt = (v, label, cur) => '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? " selected" : "") + '>' + esc(label) + '</option>';
    const ov = document.createElement("div");
    ov.className = "oe-ov";
    ov.innerHTML =
      '<div class="oe" role="dialog" aria-modal="true">' +
        '<h3>' + (isNew ? "新增訂單" : "編輯訂單") + '</h3>' +
        '<div class="oe-code">' + (isNew ? "手動建立 · 儲存後自動產生訂單碼" : esc(o.code) + ' · ' + (o.local ? "本機訂單（送出時沒連上雲端）" : "雲端訂單")) + '</div>' +
        '<div class="oe-body"><div class="oe-grid">' +
          '<div class="f"><label>顧客姓名</label><input id="oeName" value="' + esc(o.name || "") + '"></div>' +
          '<div class="f"><label>手機</label><input id="oePhone" value="' + esc(o.phone || "") + '"></div>' +
          '<div class="f"><label>LINE ID</label><input id="oeLine" value="' + esc(o.line || "") + '"></div>' +
          '<div class="f"><label>狀態</label><select id="oeStatus">' + STATUSES.map((x) => opt(x, x, o.status || "待付訂金")).join("") + '</select></div>' +
          '<div class="f"><label>機型</label><select id="oeModel">' + models.map((m) => opt(m.id, m.name, o.modelId)).join("") + '</select></div>' +
          '<div class="f"><label>天數</label><input id="oeDays" type="number" min="1" value="' + esc(o.days || 2) + '" readonly></div>' +
          '<div class="f"><label>開始日期</label><input id="oeStart" type="date" value="' + esc(o.start || "") + '"></div>' +
          '<div class="f"><label>結束日期</label><input id="oeEnd" type="date" value="' + esc(o.end || "") + '"></div>' +
          '<div class="f"><label>取件方式</label><select id="oePickup">' + opt("meet", "台北捷運中山站面交", o.pickup) + opt("post", "黑貓郵寄（運費 250）", o.pickup) + '</select></div>' +
          '<div class="f"><label>加購</label><div style="display:flex;gap:16px;padding:7px 0;font-size:12.5px">' +
            '<label style="display:flex;gap:5px;align-items:center;margin:0"><input id="oeLens" type="checkbox" style="width:auto"' + (o.lens ? " checked" : "") + '>增距鏡</label>' +
            '<label style="display:flex;gap:5px;align-items:center;margin:0"><input id="oeBatt" type="checkbox" style="width:auto"' + (o.battery ? " checked" : "") + '>電池</label>' +
          '</div></div>' +
          '<div class="f"><label>優惠券碼</label><input id="oeCoupon" value="' + esc(o.coupon || "") + '" placeholder="沒有就留空"></div>' +
          '<div class="f"><label>折抵金額</label><input id="oeOff" type="number" min="0" value="' + esc(o.couponOff || 0) + '"></div>' +
          '<div class="f"><label>租金</label><input id="oeRent" type="number" min="0" value="' + esc(o.rent || 0) + '"></div>' +
          '<div class="f"><label>押金</label><input id="oeDep" type="number" min="0" value="' + esc(o.deposit || 0) + '"></div>' +
          '<div class="f"><label>運費</label><input id="oeShip" type="number" min="0" value="' + esc(o.shipping || 0) + '"></div>' +
          '<div class="f"><label>應付總額</label><input id="oeTotal" type="number" min="0" value="' + esc(o.total || 0) + '"></div>' +
          '<div class="f"><label>已收訂金</label><input id="oeDue" type="number" min="0" value="' + esc(o.due || 0) + '"></div>' +
          '<div class="f"><label>尾款</label><input id="oeBal" type="number" min="0" value="' + esc(o.balance || 0) + '" readonly></div>' +
          '<div class="f full"><label>備註（只有你看得到）</label><input id="oeNote" value="' + esc(o.note || "") + '" placeholder="例如：已收到匯款、改期一次、要提醒帶證件"></div>' +
        '</div><div class="oe-warn" id="oeWarn"></div></div>' +
        '<div class="oe-acts">' +
          '<button class="mini" type="button" id="oeCancel">取消</button>' +
          '<button class="mini" type="button" id="oeRecalc">依日期重算金額</button>' +
          '<button class="btn btn-sm" type="button" id="oeSave">' + (isNew ? "建立訂單" : "儲存並同步") + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    const f = (id) => ov.querySelector("#" + id);
    const warn = (t) => { f("oeWarn").textContent = t || ""; };
    const num = (id) => Number(f(id).value) || 0;
    function recalc() {
      const m = models.filter((x) => x.id === f("oeModel").value)[0];
      const hasLens = !!(m && m.lens);
      f("oeLens").disabled = !hasLens;
      if (!hasLens) f("oeLens").checked = false;
      f("oeLens").parentNode.style.opacity = hasLens ? "1" : ".45";
      const d = daysBetween(f("oeStart").value, f("oeEnd").value);
      const base = m && d > 0 ? (d <= 2 ? m.price * d : m.price * 2 + m.price3 * (d - 2)) : 0;
      let lensAdd = 0;
      if (f("oeLens").checked && m && m.lens) {
        const lp = models.filter((x) => x.id === m.lens.productId)[0] || m.lens;
        lensAdd = (Number(lp.price) || 0) * d;
      }
      const batt = f("oeBatt").checked ? 50 * d : 0;
      const rent = base + lensAdd + batt;
      const dep = m ? Math.round(Number(m.deposit || 0)) : 0;
      const ship = f("oePickup").value === "post" ? Number((window.SITE_CONTENT || {}).shippingFee || window.SITE_CONFIG && window.SITE_CONFIG.shippingFee || 250) : 0;
      const off = num("oeOff");
      const total = Math.max(0, rent + dep + ship - off);
      const due = Math.min(Number(window.SITE_CONFIG && window.SITE_CONFIG.depositNow || 500), total);
      f("oeDays").value = d || "";
      f("oeRent").value = rent;
      f("oeDep").value = dep;
      f("oeShip").value = ship;
      f("oeTotal").value = total;
      f("oeDue").value = due;
      f("oeBal").value = total - due;
    }
    recalc();
    f("oeModel").addEventListener("change", recalc);
    f("oeStart").addEventListener("change", recalc);
    f("oeEnd").addEventListener("change", recalc);
    f("oePickup").addEventListener("change", recalc);
    f("oeLens").addEventListener("change", recalc);
    f("oeBatt").addEventListener("change", recalc);
    f("oeCoupon").addEventListener("change", () => {
      const off = couponOffOf(f("oeCoupon").value.trim());
      if (off) f("oeOff").value = off;
      recalc();
    });
    f("oeOff").addEventListener("input", recalc);
    const syncBal = () => { f("oeBal").value = Math.max(0, num("oeTotal") - num("oeDue")); };
    f("oeTotal").addEventListener("input", syncBal);
    f("oeDue").addEventListener("input", syncBal);
    const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    f("oeCancel").addEventListener("click", close);
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    f("oeRecalc").addEventListener("click", () => { recalc(); msg("金額已依日期重算"); });
    f("oeSave").addEventListener("click", async () => {
      const start = f("oeStart").value, end = f("oeEnd").value;
      if (!start || !end) { warn("開始與結束日期都要填"); return; }
      if (start > end) { warn("結束日期不能早於開始日期"); return; }
      if (!f("oeName").value.trim()) { warn("請填顧客姓名"); return; }
      const m = models.filter((x) => x.id === f("oeModel").value)[0];
      const patch = {
        name: f("oeName").value.trim(),
        phone: f("oePhone").value.trim(),
        line: f("oeLine").value.trim(),
        modelId: f("oeModel").value,
        modelName: m ? m.name : (o.modelName || ""),
        start: start,
        end: end,
        days: Number(f("oeDays").value) || daysBetween(start, end),
        pickup: f("oePickup").value,
        lens: !!f("oeLens").checked,
        battery: !!f("oeBatt").checked,
        coupon: f("oeCoupon").value.trim().toUpperCase(),
        couponOff: num("oeOff"),
        rent: num("oeRent"),
        deposit: num("oeDep"),
        shipping: num("oeShip"),
        total: num("oeTotal"),
        due: num("oeDue"),
        balance: num("oeBal"),
        status: f("oeStatus").value,
        note: f("oeNote").value.trim()
      };
      if (isNew) {
        const d = new Date();
        const ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
        const rec = Object.assign({}, patch, {
          code: "NR" + ymd + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
          created: new Date().toISOString(),
          source: "manual"
        });
        const btnN = f("oeSave");
        btnN.disabled = true;
        warn("");
        const saveLocal = (why) => {
          const list = readOrders();
          list.unshift(rec);
          localStorage.setItem("no9_orders_v1", JSON.stringify(list.slice(0, 80)));
          try {
            const pend = JSON.parse(localStorage.getItem("no9_pending_orders_v1") || "[]");
            pend.unshift(rec);
            localStorage.setItem("no9_pending_orders_v1", JSON.stringify(pend.slice(0, 40)));
          } catch (e) {}
          close();
          resetFilters();
          renderOrders();
          msg(why || ("已建立 " + rec.code + "，先存在這台裝置，雲端接上後會自動補送"));
        };
        if (!SERVER.ok) { saveLocal(); return; }
        try {
          const capMap = {};
          (D.models || []).forEach((m) => { capMap[m.id] = Number(m.capacity || 0); });
          const r = await fetch(apiURL("create"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: rec, capacity: capMap }) });
          const res = await r.json();
          if (res && res.ok && res.order) {
            close();
            resetFilters();
            msg("已建立訂單 " + res.order.code + "，庫存已同步扣掉");
            await loadOrders(true);
            renderStock();
          } else if (r.status === 409) {
            warn(res.message || "這個檔期已滿，請換日期或改機型");
            btnN.disabled = false;
          } else if (res && res.reason === "NO_STORE") {
            saveLocal();
          } else {
            warn((res && res.message) || "建立失敗，請再試一次");
            btnN.disabled = false;
          }
        } catch (e) {
          saveLocal("連線失敗，先存在這台裝置，之後會自動補送");
        }
        return;
      }

      if (o.local) {
        const list = readOrders().map((x) => (x.code === o.code ? Object.assign({}, x, patch, { edited: new Date().toISOString() }) : x));
        localStorage.setItem("no9_orders_v1", JSON.stringify(list));
        try {
          const pend = JSON.parse(localStorage.getItem("no9_pending_orders_v1") || "[]").map((x) => (x.code === o.code ? Object.assign({}, x, patch) : x));
          localStorage.setItem("no9_pending_orders_v1", JSON.stringify(pend));
        } catch (e) {}
        close(); renderOrders(); msg("已更新本機訂單 " + o.code + "（等雲端恢復會用新資料補送）");
        return;
      }
      const btn = f("oeSave");
      btn.disabled = true;
      warn("");
      try {
        const capMap = {};
        (D.models || []).forEach((m) => { capMap[m.id] = Number(m.capacity || 0); });
        const r = await fetch(apiURL("update"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: o.code, patch: patch, capacity: capMap }) });
        const d = await r.json();
        if (!d.ok) { warn(d.message || "更新失敗"); btn.disabled = false; return; }
        close();
        msg("已更新 " + o.code + "，庫存已重新計算");
        await loadOrders(true);
        renderStock();
      } catch (e) {
        warn("連線失敗，這次沒有存到雲端。請確認網路後再按一次儲存。");
        btn.disabled = false;
      }
    });
  }

  /* ---------- 顧客與成本 ---------- */
  function money(n) { return "NT$" + Math.round(n).toLocaleString("en-US"); }
  function readOrders() {
    try { return JSON.parse(localStorage.getItem("no9_orders_v1") || "[]"); } catch (e) { return []; }
  }
  function migrateCosts() {
    const c = D.costs || (D.costs = {});
    if (!Array.isArray(c.items)) {
      const items = [];
      const old = c.models || {};
      (D.models || []).forEach((m) => {
        const v = Number(old[m.id]) || 0;
        if (v > 0) items.push({ id: "buy-" + m.id, name: m.name + " 購機", amount: v, kind: "once", modelId: m.id });
      });
      if (Number(c.monthly) > 0) items.push({ id: "monthly-1", name: "每月固定支出", amount: Number(c.monthly), kind: "monthly", modelId: "" });
      c.items = items;
      delete c.models;
      delete c.monthly;
    }
    c.items.forEach((it) => {
      if (!it.kind) it.kind = "once";
      if (it.modelId === undefined) it.modelId = "";
      if (!it.id) it.id = "it-" + Math.random().toString(36).slice(2, 9);
      it.amount = Number(it.amount) || 0;
    });
    if (!c.startDate) c.startDate = "";
    return c;
  }
  function monthsRunning() {
    const s = D.costs.startDate ? new Date(D.costs.startDate + "T00:00:00") : null;
    if (!s) return 1;
    return Math.max(1, Math.ceil((Date.now() - s) / (1000 * 60 * 60 * 24 * 30.4)));
  }
  function itemTotal(it) {
    const months = monthsRunning();
    return (Number(it.amount) || 0) * (it.kind === "monthly" ? months : 1);
  }
  function costStats() {
    const c = migrateCosts();
    const months = monthsRunning();
    const orders = readOrders().filter((o) => o.status !== "已取消");
    const totalCost = c.items.reduce((s, it) => s + itemTotal(it), 0);
    const revenue = orders.reduce((s, o) => s + Math.max(0, (Number(o.total) || 0) - (Number(o.deposit) || 0)), 0);
    const rows = (D.models || []).map((m) => {
      const own = c.items.filter((it) => it.modelId === m.id);
      const cost = own.reduce((s, it) => s + itemTotal(it), 0);
      const mine = orders.filter((o) => o.modelId === m.id);
      const rev = mine.reduce((s, o) => s + Math.max(0, (Number(o.total) || 0) - (Number(o.deposit) || 0)), 0);
      const avg = mine.length ? rev / mine.length : Number(m.price || 0) * 2;
      const remain = Math.max(0, cost - rev);
      return {
        id: m.id, name: m.name, cost, rev, count: mine.length, avg, remain,
        pct: cost > 0 ? Math.min(100, Math.round((rev / cost) * 100)) : 0,
        need: remain > 0 && avg > 0 ? Math.ceil(remain / avg) : 0
      };
    });
    const sharedItems = c.items.filter((it) => !it.modelId);
    const sharedCost = sharedItems.reduce((s, it) => s + itemTotal(it), 0);
    const known = new Set((D.models || []).map((m) => m.id));
    const otherRev = orders.filter((o) => !known.has(o.modelId)).reduce((s, o) => s + Math.max(0, (Number(o.total) || 0) - (Number(o.deposit) || 0)), 0);
    return {
      months, totalCost, revenue, rows, sharedCost, sharedItems,
      once: c.items.filter((it) => it.kind !== "monthly").reduce((s, it) => s + Number(it.amount || 0), 0),
      perMonth: c.items.filter((it) => it.kind === "monthly").reduce((s, it) => s + Number(it.amount || 0), 0),
      otherRev,
      remain: Math.max(0, totalCost - revenue),
      pct: totalCost > 0 ? Math.min(100, Math.round((revenue / totalCost) * 100)) : 0
    };
  }
  function renderCrm() {
    const st = costStats();
    const c = D.costs;
    const bar = (pct) => '<div class="pbar"><i style="width:' + Math.min(100, Math.max(0, pct)) + '%"></i></div>';
    let cards = st.rows.map((r) => {
      const done = r.cost > 0 && r.rev >= r.cost;
      return '<div class="unit">' +
        '<div class="unit-head"><b>' + esc(r.name) + '</b><span class="' + (done ? "ok" : "") + '">' + (r.cost > 0 ? (done ? "已回本" : r.pct + "%") : "未設定成本") + '</span></div>' +
        bar(r.cost > 0 ? r.pct : 0) +
        '<dl class="unit-ledger">' +
          '<div><dt>成本</dt><dd>' + (r.cost > 0 ? money(r.cost) : '—') + '</dd></div>' +
          '<div><dt>已收租金</dt><dd>' + money(r.rev) + ' · ' + r.count + ' 單</dd></div>' +
          '<div><dt>尚差</dt><dd>' + (r.remain > 0 ? money(r.remain) : "0") + '</dd></div>' +
          '<div><dt>還需單數</dt><dd>' + (r.remain <= 0 ? "—" : (r.need ? r.need + ' 單（以 ' + money(r.avg) + '/單估）' : "—")) + '</dd></div>' +
        '</dl></div>';
    }).join("");
    const sharedRevless = st.sharedCost;
    cards += '<div class="unit shared">' +
      '<div class="unit-head"><b>共同支出</b><span>不計入單機</span></div>' +
      '<dl class="unit-ledger">' +
        '<div><dt>筆數</dt><dd>' + (st.sharedItems.length ? st.sharedItems.length + ' 筆' : '—') + '</dd></div>' +
        '<div><dt>金額</dt><dd>' + money(sharedRevless) + '</dd></div>' +
      '</dl>' +
      '<p class="unit-note">廣告、耗材、運費補貼這類不分機型的支出放這裡，只算進總表，不影響單機回本</p></div>';

    $("#crmDash").innerHTML =
      '<div class="kpis">' +
        '<div class="kpi"><div class="k">總支出</div><b>' + money(st.totalCost) + '</b></div>' +
        '<div class="kpi"><div class="k">總租金收入</div><b>' + money(st.revenue) + '</b></div>' +
        '<div class="kpi"><div class="k">整體回本</div><b>' + st.pct + '%</b></div>' +
        '<div class="kpi"><div class="k">尚差</div><b>' + money(st.remain) + '</b></div>' +
      '</div>' + bar(st.pct) +
      '<p class="hint" style="font-size:11.5px;color:#5A5E80">' +
        '一次性支出 ' + money(st.once) + '　·　每月支出 ' + money(st.perMonth) + ' × ' + st.months + ' 個月 ＝ ' + money(st.perMonth * st.months) + '<br>' +
        '租金收入只計算「訂單總額 − 押金」，押金是代收，不算收入' +
        (st.otherRev > 0 ? '<br>另有 ' + money(st.otherRev) + ' 來自已不在清單的舊機型訂單' : '') +
      '</p>' +
      '<h3 style="font-size:14px;margin:20px 0 8px">單機回本狀況</h3>' +
      '<div class="units">' + cards + '</div>';

    $("#crmCost").innerHTML =
      '<h3 style="font-size:14px;margin:18px 0 6px">支出明細</h3>' +
      '<p class="sub" style="margin-bottom:10px">一筆一列，系統自動加總；每月型會乘上經營月數，單機型只算該台的收入與成本</p>' +
      '<div class="grid2">' +
        '<div class="f"><label>開始營運日</label><input type="date" id="crmStart" value="' + esc(c.startDate || "") + '"></div>' +
        '<div class="f"><label>已計算月數</label><input type="text" value="' + st.months + ' 個月（依開始營運日自動算）" readonly></div>' +
      '</div>' +
      '<table class="ledger"><thead><tr><th style="width:34%">項目</th><th>類型</th><th>歸屬</th><th style="width:16%">金額</th><th style="width:56px"></th></tr></thead><tbody>' +
      (c.items.length
        ? c.items.map((it, i) =>
          '<tr>' +
            '<td><input data-ci="' + i + '" data-cif="name" value="' + esc(it.name || "") + '" placeholder="例如 S26 Ultra 購機"></td>' +
            '<td><select data-ci="' + i + '" data-cif="kind"><option value="once"' + (it.kind !== "monthly" ? " selected" : "") + '>一次性</option><option value="monthly"' + (it.kind === "monthly" ? " selected" : "") + '>每月</option></select></td>' +
            '<td><select data-ci="' + i + '" data-cif="modelId"><option value="">共同</option>' +
              (D.models || []).map((m) => '<option value="' + m.id + '"' + (it.modelId === m.id ? " selected" : "") + '>' + esc(m.name) + '</option>').join("") +
            '</select></td>' +
            '<td><input type="number" data-ci="' + i + '" data-cif="amount" value="' + (Number(it.amount) || 0) + '"></td>' +
            '<td><button class="mini del" type="button" data-del-cost="' + i + '">刪除</button></td>' +
          '</tr>').join("")
        : '<tr><td colspan="5" style="color:#878BA8">還沒有支出項目，按下面新增</td></tr>') +
      '</tbody><tfoot><tr><td colspan="3">合計（一次性 ' + money(st.once) + '・每月 ' + money(st.perMonth) + '）</td><td><b>' + money(st.totalCost) + '</b></td><td></td></tr></tfoot></table>' +
      '<button class="add" type="button" id="addCost">＋ 新增支出項目</button>';

    $("#crmStart").addEventListener("change", (e) => { D.costs.startDate = e.target.value; renderCrm(); msg("有未儲存的修改"); });
    $("#addCost").addEventListener("click", () => {
      D.costs.items.push({ id: "it-" + Math.random().toString(36).slice(2, 9), name: "", amount: 0, kind: "once", modelId: "" });
      renderCrm(); msg("已新增一列，記得填金額");
    });
    $$("[data-ci]").forEach((el) => el.addEventListener("input", () => {
      const it = D.costs.items[Number(el.dataset.ci)];
      const f = el.dataset.cif;
      it[f] = f === "amount" ? Number(el.value) || 0 : el.value;
      msg("有未儲存的修改");
    }));
    $$("[data-ci]").forEach((el) => el.addEventListener("change", () => {
      const it = D.costs.items[Number(el.dataset.ci)];
      const f = el.dataset.cif;
      if (f === "kind" || f === "modelId") { renderCrm(); msg("有未儲存的修改"); }
    }));
    $$("[data-del-cost]").forEach((b) => b.addEventListener("click", () => {
      D.costs.items.splice(Number(b.dataset.delCost), 1); renderCrm(); msg("已刪除，記得儲存");
    }));
    renderCrmList();
    renderOrders();
    if (!SERVER.orders) loadOrders(true);
  }
  function renderCrmList() {
    if (!D.customers) D.customers = {};
    const q = ($("#crmSearch").value || "").trim().toLowerCase();
    const map = {};
    readOrders().forEach((o) => {
      if (o.status === "已取消") return;
      const p = o.phone || "未填電話";
      const row = map[p] || (map[p] = { phone: p, name: o.name || "", line: o.line || "", email: o.email || "", count: 0, rev: 0, last: "" });
      row.count += 1;
      row.rev += Math.max(0, (Number(o.total) || 0) - (Number(o.deposit) || 0));
      if ((o.start || "") > row.last) row.last = o.start || "";
      row.name = row.name || o.name || "";
    });
    let rows = Object.values(map).sort((a, b) => b.rev - a.rev);
    if (q) rows = rows.filter((r) => (r.name + r.phone + r.line).toLowerCase().indexOf(q) > -1);
    if (!rows.length) {
      $("#crmList").innerHTML = '<p class="sub" style="margin-top:10px">這台裝置還沒有預約紀錄客人在這台電腦／手機完成預約後就會出現在這裡</p>';
      return;
    }
    $("#crmList").innerHTML =
      '<table class="crm"><thead><tr><th>顧客</th><th>聯絡</th><th>預約 / 營收</th><th>最近租期</th><th style="width:38%">備註</th></tr></thead><tbody>' +
      rows.map((r) =>
        '<tr><td><b>' + esc(r.name || "—") + '</b><div style="font-size:11px;color:#7A80A0">' + esc(r.phone) + '</div></td>' +
        '<td style="font-size:11px;color:#5A5E80">' + (r.line ? "LINE " + esc(r.line) + "<br>" : "") + esc(r.email || "") + '</td>' +
        '<td>' + r.count + ' 筆<div style="font-size:11px;color:#5A5E80">' + money(r.rev) + '</div></td>' +
        '<td style="font-size:11px">' + esc(r.last || "—") + '</td>' +
        '<td><textarea class="crm-note" data-note="' + esc(r.phone) + '" placeholder="例如：易碎體質、要提醒帶證件、喜歡哪一支">' + esc((D.customers[r.phone] && D.customers[r.phone].note) || "") + '</textarea></td></tr>'
      ).join("") + '</tbody></table>';
    $$("[data-note]").forEach((el) => el.addEventListener("input", () => {
      const key = el.dataset.note;
      D.customers[key] = D.customers[key] || {};
      D.customers[key].note = el.value;
      msg("備註未儲存");
    }));
  }
  $("#crmSearch").addEventListener("input", renderCrmList);

  /* ---------- save / download / reset ---------- */
  $("#saveBtn").addEventListener("click", () => {
    localStorage.setItem(KEY, JSON.stringify(D));
    msg("已儲存，正在重新載入…");
    setTimeout(() => location.reload(), 500);
  });
  $("#downloadBtn").addEventListener("click", () => {
    const body = "window.SITE_CONTENT = " + JSON.stringify(D, null, 2) + ";\n\n(function(){try{var s=JSON.parse(localStorage.getItem('no9_content_v1')||'null');if(s)window.SITE_CONTENT=Object.assign({},window.SITE_CONTENT,s);}catch(e){}})();\n";
    const blob = new Blob([body], { type: "text/javascript;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "content.js";
    document.body.appendChild(a); a.click(); a.remove();
    msg("已下載 content.js，請上傳覆蓋 GitHub 的同名檔案");
  });
  $("#resetBtn").addEventListener("click", () => {
    if (!confirm("還原成預設內容？你手動改的文字與圖片會消失。")) return;
    localStorage.removeItem(KEY); location.reload();
  });

  renderModels(); renderStock(); renderFaq(); renderCoupons(); renderViewsEdit(); renderCrm();

  /* ---------- 同步控制 ---------- */
  const keyInput = $("#syncKey");
  if (keyInput) {
    keyInput.value = SYNC_KEY;
    keyInput.addEventListener("change", () => {
      SYNC_KEY = keyInput.value.trim() || "0909";
      localStorage.setItem("no9_sync_key", SYNC_KEY);
      loadOrders(true);
    });
  }
  const syncBtn = $("#syncOrders");
  if (syncBtn) syncBtn.addEventListener("click", () => loadOrders(false));
  const newBtn = $("#newOrder");
  if (newBtn) newBtn.addEventListener("click", () => openOrderEditor(newOrderDraft(), true));
  const os = $("#orderSearch");
  if (os) os.addEventListener("input", () => { ORDER_Q = os.value; renderOrders(); });
  const of = $("#orderFilter");
  if (of) of.addEventListener("change", () => { ORDER_F = of.value; renderOrders(); });
  setInterval(() => {
    const panel = document.querySelector('[data-panel="orders"]');
    if (panel && !panel.hidden) loadOrders(true);
  }, 60000);
})();
