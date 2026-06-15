/* ============ NusaBeli Area 6 — Frontend (terhubung ke API SQLite) ============ */

const NB = {
  /* ---------- "API" lokal: router ke Store (localStorage) ----------
     Tanda tangan dipertahankan seperti versi server agar semua halaman
     tetap bekerja tanpa perubahan: NB.api(path, method, body)         */
  async api(path, method = "GET", body = {}) {
    const [p, qs] = path.split("?");
    const qid = qs ? new URLSearchParams(qs).get("id") : null;
    const A = Store.api;
    switch (`${method} ${p}`) {
      case "GET /api/bootstrap":         return A.bootstrap();
      case "GET /api/products":          return A.products();
      case "GET /api/vouchers":          return A.vouchers();
      case "POST /api/vouchers/claim":   return A.claim(body);
      case "POST /api/vouchers/code":    return A.code(body);
      case "GET /api/cart":              return A.cartGet();
      case "POST /api/cart":             return A.cartAdd(body);
      case "PATCH /api/cart":            return A.cartPatch(body);
      case "DELETE /api/cart":           return A.cartDelete(qid);
      case "POST /api/checkout/preview": return A.preview(body);
      case "POST /api/checkout":         return A.checkout(body);
      case "GET /api/orders":            return A.orders();
      case "GET /api/points":            return A.points();
      case "POST /api/points/redeem":    return A.redeem(body);
      case "GET /api/campaigns":         return A.campaignsGet();
      case "POST /api/campaigns":        return A.campaignCreate(body);
      case "PATCH /api/campaigns":       return A.campaignToggle(body);
      case "DELETE /api/campaigns":      return A.campaignDelete(qid);
      case "GET /api/shop-vouchers":     return A.shopVouchersGet();
      case "POST /api/shop-vouchers":    return A.shopVoucherCreate(body);
      case "DELETE /api/shop-vouchers":  return A.shopVoucherDelete(qid);
      case "GET /api/flash":             return A.flashGet();
      case "POST /api/flash":            return A.flashAdd(body);
      case "PATCH /api/flash":           return A.flashUpdate(body);
      case "DELETE /api/flash":          return A.flashRemove(qid);
      case "GET /api/themes":            return A.themesGet();
      case "POST /api/themes":           return A.themeCreate(body);
      case "PATCH /api/themes":          return A.themeToggle(body);
      case "DELETE /api/themes":         return A.themeDelete(qid);
      case "GET /api/notifs":            return A.notifsGet();
      case "POST /api/notifs":           return A.notifCreate(body);
      case "DELETE /api/notifs":         return A.notifDelete(qid);
      case "POST /api/reset":            return A.reset();
      default: throw new Error("Endpoint tidak dikenal: " + method + " " + p);
    }
  },

  /* ---------- cadangkan / pulihkan data (agar tidak mudah hilang) ---------- */
  exportData() {
    const blob = new Blob([Store.api.exportData()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "nusabeli-data-cadangan.json";
    a.click();
    URL.revokeObjectURL(a.href);
    this.toast("Cadangan data diunduh — simpan file ini baik-baik.", "solar:download-bold");
  },

  importData() {
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = "application/json,.json";
    inp.onchange = () => {
      const f = inp.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const r = Store.api.importData(rd.result);
          this.toast(r.message);
          setTimeout(() => location.reload(), 700);
        } catch (e) { this.err(e); }
      };
      rd.readAsText(f);
    };
    inp.click();
  },

  fmtRp(n) { return "Rp " + Number(n || 0).toLocaleString("id-ID"); },
  fmtPts(n) { return Number(n || 0).toLocaleString("id-ID"); },

  /* ---------- header sync ---------- */
  async bootstrap() {
    try {
      const b = await this.api("/api/bootstrap");
      this.user = b.user;
      const c = document.getElementById("cartBadge");
      if (c) { c.textContent = b.cartCount; c.style.display = b.cartCount > 0 ? "flex" : "none"; }
      const p = document.getElementById("pointsChip");
      if (p) p.textContent = this.fmtPts(b.user.points) + " Poin";
      const bd = document.getElementById("bellList");
      if (bd) bd.innerHTML = b.notifications.map(n => `
        <div class="bnotif"><div class="bi"><iconify-icon icon="${n.icon}"></iconify-icon></div>
        <div><div class="bt">${n.title}</div><div class="bd">${n.time_label}</div></div></div>`).join("");
      this.applyNotifRead();
      return b;
    } catch (e) { /* server belum jalan — halaman statis tetap tampil */ }
  },

  /* ---------- notifikasi: tandai dibaca (persisten antar halaman) ---------- */
  NOTIF_READ_KEY: "nb6_notif_read",
  applyNotifRead() {
    let read = false;
    try { read = localStorage.getItem(this.NOTIF_READ_KEY) === "1"; } catch (e) {}
    const badge = document.querySelector("#bellBtn .hbadge");
    if (badge) badge.style.display = read ? "none" : "flex";
    if (read) document.querySelectorAll("#bellList .bnotif").forEach(n => n.classList.add("read"));
  },
  markNotifRead() {
    try { localStorage.setItem(this.NOTIF_READ_KEY, "1"); } catch (e) {}
    this.applyNotifRead();
    this.toast("Semua notifikasi ditandai sudah dibaca.", "solar:check-read-linear");
  },

  /* ---------- UI: toast & modal ---------- */
  toast(msg, icon = "solar:check-circle-bold", warn = false) {
    let host = document.getElementById("toasts");
    if (!host) { host = document.createElement("div"); host.id = "toasts"; document.body.appendChild(host); }
    const t = document.createElement("div");
    t.className = "toast" + (warn ? " warn" : "");
    t.innerHTML = `<iconify-icon icon="${icon}"></iconify-icon> ${msg}`;
    host.appendChild(t);
    setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity .3s"; setTimeout(() => t.remove(), 320); }, 3000);
  },

  err(e) { this.toast(e.message || String(e), "solar:danger-triangle-bold", true); },

  confirm(title, body, onOk, okLabel = "Ya, Lanjutkan") {
    const ov = document.createElement("div");
    ov.className = "overlay open";
    ov.innerHTML = `<div class="modal">
      <h3><iconify-icon icon="solar:question-circle-bold" style="color:var(--green); font-size:22px;"></iconify-icon> ${title}</h3>
      <div class="mbody">${body}</div>
      <div class="macts"><button class="mbtn no">Batal</button><button class="mbtn go">${okLabel}</button></div>
    </div>`;
    ov.querySelector(".no").onclick = () => ov.remove();
    ov.querySelector(".go").onclick = () => { ov.remove(); onOk(); };
    ov.addEventListener("click", e => { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
  },

  modalInfo(title, bodyHTML, okLabel = "Selesai", onClose) {
    const ov = document.createElement("div");
    ov.className = "overlay open";
    ov.innerHTML = `<div class="modal">
      <h3><iconify-icon icon="solar:check-circle-bold" style="color:var(--green); font-size:24px;"></iconify-icon> ${title}</h3>
      <div class="mbody">${bodyHTML}</div>
      <div class="macts"><button class="mbtn go">${okLabel}</button></div>
    </div>`;
    ov.querySelector(".go").onclick = () => { ov.remove(); if (onClose) onClose(); };
    document.body.appendChild(ov);
  },

  /* ---------- aksi umum ---------- */
  async claim(id, btn) {
    try {
      const r = await this.api("/api/vouchers/claim", "POST", { id });
      this.toast(r.message, "solar:ticket-sale-bold");
      if (btn) { btn.textContent = "✓ Diklaim"; btn.classList.add("claimed"); btn.disabled = true; }
      if (typeof renderVoucherPage === "function") renderVoucherPage();
    } catch (e) { this.err(e); }
  },

  async submitCode(inputEl) {
    const code = (inputEl.value || "").trim().toUpperCase();
    if (!code) { this.toast("Masukkan kode promo dulu, ya.", "solar:danger-triangle-bold", true); return; }
    try {
      const r = await this.api("/api/vouchers/code", "POST", { code });
      inputEl.value = "";
      this.toast(r.message, "solar:confetti-bold");
      if (typeof renderVoucherPage === "function") renderVoucherPage();
    } catch (e) { this.err(e); }
  },

  /* "Pakai" voucher → alur e-commerce: pilih barang dulu, terapkan di keranjang */
  async useVoucher() {
    try {
      const cart = await this.api("/api/cart");
      if (cart.count === 0) {
        this.confirm("Pilih barang dulu, yuk 🛒",
          "Voucher diterapkan saat <b>checkout</b>. Keranjangmu masih kosong — pilih barang dulu di beranda, lalu pakai vouchernya di halaman keranjang.",
          () => { location.href = "index.html#flash"; }, "Belanja Sekarang");
      } else {
        location.href = "cart.html";
      }
    } catch (e) { this.err(e); }
  },

  async addCart(productId, btn) {
    try {
      const r = await this.api("/api/cart", "POST", { product_id: productId });
      this.toast(r.message + " · <u>Lihat keranjang</u>", "solar:cart-plus-bold");
      const c = document.getElementById("cartBadge");
      if (c) { c.textContent = r.cartCount; c.style.display = "flex"; }
      if (btn) { btn.innerHTML = '<iconify-icon icon="solar:check-circle-bold"></iconify-icon> Ditambahkan'; setTimeout(() => btn.innerHTML = '<iconify-icon icon="solar:cart-plus-bold"></iconify-icon> Keranjang', 1500); }
    } catch (e) { this.err(e); }
  },

  copyText(text, okMsg) {
    const done = () => this.toast(okMsg, "solar:copy-bold");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => { this.fallbackCopy(text); done(); });
    } else { this.fallbackCopy(text); done(); }
  },
  fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    ta.remove();
  },

  async resetDemo() {
    this.confirm("Reset data demo?", "Semua data (keranjang, voucher diklaim, pesanan, poin, kampanye) kembali ke kondisi awal.", async () => {
      try { const r = await this.api("/api/reset", "POST", {}); try { localStorage.removeItem(this.NOTIF_READ_KEY); } catch (e) {} this.toast(r.message); setTimeout(() => location.reload(), 700); }
      catch (e) { this.err(e); }
    }, "Ya, Reset");
  },

  /* ---------- countdown & carousel & bell ---------- */
  countdown() {
    const els = document.querySelectorAll("[data-count]");
    if (!els.length) return;
    const tick = () => {
      const now = new Date();
      const end = new Date(now); end.setHours(24, 0, 0, 0);
      let s = Math.max(0, Math.floor((end - now) / 1000));
      const h = String(Math.floor(s / 3600)).padStart(2, "0");
      const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
      const d = String(s % 60).padStart(2, "0");
      els.forEach(el => el.innerHTML =
        `<span class="t">${h}</span><span class="c">:</span><span class="t">${m}</span><span class="c">:</span><span class="t">${d}</span>`);
    };
    tick(); setInterval(tick, 1000);
  },

  carousel() {
    const slides = document.querySelectorAll(".slide");
    const dots = document.querySelectorAll(".cdot");
    if (!slides.length) return;
    let i = 0, timer;
    const show = n => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle("on", k === i));
      dots.forEach((d, k) => d.classList.toggle("on", k === i));
    };
    const auto = () => { clearInterval(timer); timer = setInterval(() => show(i + 1), 5000); };
    document.querySelector(".car-prev")?.addEventListener("click", () => { show(i - 1); auto(); });
    document.querySelector(".car-next")?.addEventListener("click", () => { show(i + 1); auto(); });
    dots.forEach((d, k) => d.addEventListener("click", () => { show(k); auto(); }));
    show(0); auto();
  },

  bell() {
    const btn = document.getElementById("bellBtn");
    const drop = document.getElementById("bellDrop");
    if (!btn || !drop) return;
    btn.addEventListener("click", e => { e.stopPropagation(); drop.classList.toggle("open"); });
    document.addEventListener("click", e => { if (!drop.contains(e.target)) drop.classList.remove("open"); });
    const markLink = drop.querySelector(".bh a");
    if (markLink) markLink.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); this.markNotifRead(); });
  },

  search() {
    const inp = document.getElementById("searchInput");
    if (!inp) return;
    inp.addEventListener("input", () => {
      const q = inp.value.toLowerCase();
      document.querySelectorAll(".pcard[data-name]").forEach(c => {
        c.style.display = c.dataset.name.toLowerCase().includes(q) ? "" : "none";
      });
    });
  },

  init() { this.bootstrap(); this.countdown(); this.carousel(); this.bell(); this.search(); },
};

/* ---------- render helpers ---------- */
function productCardHTML(p) {
  const disc = p.orig_price ? Math.round((1 - p.price / p.orig_price) * 100) : 0;
  const left = p.flash ? Math.max(0, p.quota - p.quota_used) : 0;
  const pct = p.flash && p.quota ? Math.round(p.quota_used / p.quota * 100) : 0;
  return `
  <div class="pcard" data-name="${p.name}">
    ${p.flash ? `<span class="pdisc">-${disc}%</span>` : p.sponsored ? `<span class="pspons">Sponsored · NusaAds</span>` : ""}
    <img class="pimg" src="${p.img}" onerror="this.onerror=null;this.src='https://picsum.photos/seed/${p.seed}/480/340'" alt="${p.name}">
    <div class="pbody">
      <div class="pname">${p.name}</div>
      <div class="pprice">${NB.fmtRp(p.price)}</div>
      ${p.orig_price ? `<div class="pstrike">${NB.fmtRp(p.orig_price)}</div>` : ""}
      ${p.flash ? `
        <div class="qbar"><div class="qfill" style="width:${pct}%"></div></div>
        <div class="qtext">${left <= 10 ? `Tersisa ${left} — segera habis!` : `Tersisa ${left}`}</div>` : `
        <div class="pmeta"><iconify-icon icon="solar:star-bold" class="star"></iconify-icon> ${p.rating} · ${p.sold} terjual</div>
        <div class="pmeta"><iconify-icon icon="solar:map-point-bold"></iconify-icon> ${p.city}</div>`}
      <button class="addcart" onclick="NB.addCart(${p.id}, this)"><iconify-icon icon="solar:cart-plus-bold"></iconify-icon> Keranjang</button>
    </div>
  </div>`;
}

function voucherCardHTML(v) {
  const typeLabel = { diskon: "Diskon", ongkir: "Ongkir", cashback: "Cashback", toko: "Toko" }[v.vtype] || v.vtype;
  const source = (v.source === "seller" || v.vtype === "toko")
    ? `<div class="vsrc"><iconify-icon icon="solar:shop-bold"></iconify-icon> Voucher Seller · ${v.store || "Toko BatikAsli"}</div>`
    : `<div class="vsrc"><iconify-icon icon="solar:verified-check-bold"></iconify-icon> Voucher Resmi NusaBeli</div>`;
  const quotaHtml = v.quota_pct > 0 ? `
      <div class="vkbar"><div class="vkfill" style="width:${v.quota_pct}%"></div></div>
      <div class="vktext">Kuota terpakai ${v.quota_pct}%</div>` : "";
  const expChip = `<span class="vexp ${v.warn ? "warn" : "ok"}"><iconify-icon icon="solar:clock-circle-bold"></iconify-icon> ${v.expiry}</span>`;

  let rowRight = "", blockBtn = "", hint = "";
  if (v.status === "used") {
    rowRight = `<span class="vtag grey"><iconify-icon icon="solar:check-read-linear"></iconify-icon> Terpakai</span>`;
  } else if (v.status === "claimed") {
    rowRight = `<span class="vtag"><iconify-icon icon="solar:check-circle-bold"></iconify-icon> Diklaim</span>`;
    if (v.eligible === false && v.reason) {
      hint = `<div class="vktext" style="color:var(--red);"><iconify-icon icon="solar:info-circle-bold"></iconify-icon> ${v.reason}</div>`;
    }
    blockBtn = `<button class="vbtn block" onclick="NB.useVoucher()"><iconify-icon icon="solar:cart-check-bold"></iconify-icon> Pakai di Keranjang</button>`;
  } else {
    rowRight = `<button class="vbtn" style="margin-left:auto;" onclick="NB.claim('${v.id}', this)">Klaim</button>`;
  }

  return `
  <div class="vcard" data-vtype="${v.vtype}">
    <div class="vleft vl-${v.vtype}"><iconify-icon icon="${v.icon}"></iconify-icon><div class="vt">${typeLabel}</div></div>
    <div class="vbody">
      <div class="vtitle">${v.title}</div>
      ${source}
      <div class="vterm">${v.description}</div>
      ${quotaHtml}${hint}
      <div class="vrow">${expChip}${rowRight}</div>
      ${blockBtn}
    </div>
  </div>`;
}

document.addEventListener("DOMContentLoaded", () => NB.init());

/* ---------- sinkronisasi antar-tab ----------
   Bila data diubah dari tab lain (mis. tambah/hapus voucher atau kampanye di
   Seller Center), tab Beranda/halaman lain yang terbuka otomatis memuat ulang
   agar tampilannya selalu menyesuaikan data terbaru. */
(() => {
  let syncing = false;
  window.addEventListener("storage", e => {
    if (syncing) return;
    if (e.key === "nb6_db_v3" || e.key === "nb6_db_v3_backup") {
      syncing = true;
      location.reload();
    }
  });
})();
