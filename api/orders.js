// NO.9 訂單與庫存同步 API（Vercel Serverless + Upstash Redis REST）
// 環境變數：UPSTASH_REDIS_REST_URL、UPSTASH_REDIS_REST_TOKEN、ADMIN_KEY（預設 0909）

const RURL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const RTOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const ADMIN_KEY = process.env.ADMIN_KEY || "0909";
const ORDERS = "no9:orders:v1";
const STOCK = "no9:stock:v1";

async function redis(...cmd) {
  const res = await fetch(RURL, {
    method: "POST",
    headers: { Authorization: "Bearer " + RTOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(cmd)
  });
  const j = await res.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

async function readJSON(key, fallback) {
  const v = await redis("GET", key);
  if (!v) return fallback;
  try { return JSON.parse(v); } catch (e) { return fallback; }
}

const writeJSON = (key, val) => redis("SET", key, JSON.stringify(val));

function dayList(start, end) {
  const out = [];
  const d = new Date(start + "T00:00:00");
  const last = new Date(end + "T00:00:00");
  let guard = 0;
  while (d <= last && guard < 400) {
    out.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"));
    d.setDate(d.getDate() + 1);
    guard++;
  }
  return out;
}

function isActive(o) {
  return o && o.status !== "已取消";
}

function reservedMap(orders, start, end) {
  const days = dayList(start, end);
  const out = {};
  orders.filter(isActive).forEach((o) => {
    if (!o.start || !o.end) return;
    days.forEach((k) => {
      if (k >= o.start && k <= o.end) {
        out[o.modelId] = out[o.modelId] || {};
        out[o.modelId][k] = (out[o.modelId][k] || 0) + 1;
      }
    });
  });
  return out;
}

function makeCode(now) {
  const y = String(now.getFullYear()).slice(2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return "NR" + y + m + d + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
}

function slim(o) {
  return {
    code: o.code, created: o.created, status: o.status, name: o.name, phone: o.phone, line: o.line, email: o.email,
    modelId: o.modelId, modelName: o.modelName, start: o.start, end: o.end, days: o.days, lens: o.lens, battery: o.battery,
    pickup: o.pickup, rent: o.rent, deposit: o.deposit, shipping: o.shipping, total: o.total, due: o.due, balance: o.balance,
    coupon: o.coupon, couponOff: o.couponOff, note: o.note, updated: o.updated
  };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!RURL || !RTOKEN) {
    return res.status(200).json({ ok: false, reason: "NO_STORE", message: "尚未設定雲端資料庫，改用本機暫存" });
  }
  const q = req.query || {};
  const action = q.action || "stock";
  const body = typeof req.body === "object" && req.body ? req.body : {};
  const admin = (q.key || body.key || "") === ADMIN_KEY;

  try {
    if (action === "stock") {
      const start = q.start || new Date().toISOString().slice(0, 10);
      const end = q.end || start;
      const orders = await readJSON(ORDERS, []);
      const manual = await readJSON(STOCK, {});
      return res.status(200).json({ ok: true, reserved: reservedMap(orders, start, end), manual });
    }

    if (action === "create") {
      const order = body.order || {};
      if (!order.modelId || !order.start || !order.end) return res.status(400).json({ ok: false, message: "訂單資料不完整" });
      const capacity = body.capacity || {};
      const orders = await readJSON(ORDERS, []);
      const manual = await readJSON(STOCK, {});
      if (order.code) {
        const dup = orders.filter((o) => o.code === order.code)[0];
        if (dup) return res.status(200).json({ ok: true, order: slim(dup), duplicate: true });
      }
      const reserved = reservedMap(orders, order.start, order.end);
      const days = dayList(order.start, order.end);
      const cap = Number(capacity[order.modelId] || 0);
      for (const k of days) {
        const mk = order.modelId + "|" + k;
        const base = Object.prototype.hasOwnProperty.call(manual, mk) ? Number(manual[mk]) : cap;
        const used = (reserved[order.modelId] && reserved[order.modelId][k]) || 0;
        if (base - used < 1) return res.status(409).json({ ok: false, message: "這個檔期已被預約，請換日期或機型", date: k });
      }
      let code = order.code || makeCode(new Date());
      while (orders.some((o) => o.code === code)) code = makeCode(new Date());
      const rec = Object.assign({}, order, { code, created: new Date().toISOString(), status: order.status || "待付訂金", synced: true });
      orders.push(rec);
      await writeJSON(ORDERS, orders);
      return res.status(200).json({ ok: true, order: rec });
    }

    if (action === "find") {
      const orders = await readJSON(ORDERS, []);
      const code = String(q.code || "").trim().toUpperCase();
      const phone = String(q.phone || "").replace(/[^0-9]/g, "");
      const hit = orders.filter((o) => (code && o.code === code) || (phone && String(o.phone || "").replace(/[^0-9]/g, "") === phone));
      return res.status(200).json({ ok: true, orders: hit.map(slim) });
    }

    if (!admin) return res.status(401).json({ ok: false, message: "金鑰不正確" });

    if (action === "list") {
      const orders = await readJSON(ORDERS, []);
      orders.sort((a, b) => String(b.created).localeCompare(String(a.created)));
      return res.status(200).json({ ok: true, orders: orders.map(slim) });
    }

    if (action === "status") {
      const orders = await readJSON(ORDERS, []);
      const o = orders.find((x) => x.code === body.code);
      if (!o) return res.status(404).json({ ok: false, message: "找不到訂單" });
      o.status = body.status || o.status;
      o.updated = new Date().toISOString();
      await writeJSON(ORDERS, orders);
      return res.status(200).json({ ok: true, order: slim(o) });
    }

    if (action === "update") {
      const code = String(body.code || "");
      const patch = body.patch || {};
      const orders = await readJSON(ORDERS, []);
      const idx = orders.findIndex((o) => o.code === code);
      if (idx < 0) return res.status(404).json({ ok: false, message: "找不到這筆訂單" });
      const cur = orders[idx];
      const next = Object.assign({}, cur, patch);
      if (!next.start || !next.end || next.start > next.end) return res.status(400).json({ ok: false, message: "日期不正確，結束日不能早於開始日" });
      const cap = body.capacity || {};
      const manual = await readJSON(STOCK, {});
      const others = orders.filter((o, i) => i !== idx);
      const reserved = reservedMap(others, next.start, next.end);
      const capOf = Number(cap[next.modelId] || 0);
      for (const k of dayList(next.start, next.end)) {
        const mk = next.modelId + "|" + k;
        const base = Object.prototype.hasOwnProperty.call(manual, mk) ? Number(manual[mk]) : capOf;
        const used = (reserved[next.modelId] && reserved[next.modelId][k]) || 0;
        if (base > 0 && base - used < 1) {
          return res.status(409).json({ ok: false, message: "改成這個日期會超過庫存（" + k + " 已滿），請換日期或先去庫存頁調高台數", date: k });
        }
      }
      next.days = Number(next.days) || dayList(next.start, next.end).length;
      ["rent", "deposit", "shipping", "total", "due", "balance", "couponOff"].forEach((k) => {
        if (next[k] !== undefined) next[k] = Math.max(0, Number(next[k]) || 0);
      });
      next.updated = new Date().toISOString();
      orders[idx] = next;
      await writeJSON(ORDERS, orders);
      return res.status(200).json({ ok: true, order: slim(next) });
    }

    if (action === "remove") {
      const orders = await readJSON(ORDERS, []);
      const left = orders.filter((x) => x.code !== body.code);
      await writeJSON(ORDERS, left);
      return res.status(200).json({ ok: true, removed: orders.length - left.length });
    }

    if (action === "stockSet") {
      const manual = await readJSON(STOCK, {});
      dayList(body.from, body.to || body.from).forEach((k) => {
        manual[body.id + "|" + k] = Number(body.qty) || 0;
      });
      await writeJSON(STOCK, manual);
      return res.status(200).json({ ok: true, manual });
    }

    if (action === "stockClear") {
      const manual = await readJSON(STOCK, {});
      delete manual[body.keyName];
      await writeJSON(STOCK, manual);
      return res.status(200).json({ ok: true, manual });
    }

    return res.status(400).json({ ok: false, message: "未知的動作" });
  } catch (e) {
    return res.status(500).json({ ok: false, message: String(e.message || e) });
  }
};
