/* ================================================================
   NusaBeli Area 6 — Data Store berbasis localStorage
   - Simpan ganda (primary + backup) agar data tidak mudah hilang
   - Validasi saat load; jika primary rusak → pulih dari backup
   - Ekspor / impor JSON untuk cadangan permanen
   - Tanpa server: semua logika (rule engine, checkout, CRUD) di sini
   ================================================================ */

const Store = (() => {
  const KEY = "nb6_db_v3";
  const BACKUP = "nb6_db_v3_backup";
  const SHIPPING_FLAT = 15000;

  const fmtRp = n => "Rp " + Number(n || 0).toLocaleString("id-ID");
  const nowLabel = () => new Date().toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

  const U = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=480&q=70`;

  /* ---------------- seed data (kondisi awal demo) ---------------- */
  function seed() {
    return {
      version: 3,
      user: { name: "Candra K.", initials: "CK", points: 12450, tier: "Gold", referral_code: "NUSA-CK5", ref_joined: 12, ref_transacted: 8, ref_commission: 240000 },
      products: [
        { id: 1,  name: "Kopi Gayo Arabica Single Origin 500g",      price: 52500,  orig_price: 150000, img: U("1447933601403-0c6688de566e"), seed: "kopi",     rating: "4.9", sold: "2rb+", city: "Aceh Tengah", flash: 1, quota: 40, quota_used: 31, sponsored: 0 },
        { id: 2,  name: "Madu Hutan Sumbawa Asli 650ml",             price: 76500,  orig_price: 170000, img: U("1558642452-9d2a7deb7f62"),  seed: "madu",     rating: "4.8", sold: "1rb+", city: "Sumbawa",     flash: 1, quota: 50, quota_used: 32, sponsored: 0 },
        { id: 3,  name: "Kursi Kayu Jati Jepara Minimalis",          price: 425000, orig_price: 850000, img: U("1503602642458-232111445657"),seed: "kursi",    rating: "4.9", sold: "350",  city: "Jepara",      flash: 1, quota: 60, quota_used: 27, sponsored: 0 },
        { id: 4,  name: "Sepatu Kulit Cibaduyut Handmade",           price: 196000, orig_price: 490000, img: U("1549298916-b41d501d3772"),  seed: "sepatu",   rating: "4.7", sold: "820",  city: "Bandung",     flash: 1, quota: 50, quota_used: 19, sponsored: 0 },
        { id: 5,  name: "Tas Kulit Asli Garut Premium",              price: 89000,  orig_price: 295000, img: U("1553062407-98eeb64c6a62"),  seed: "tas",      rating: "4.8", sold: "1rb+", city: "Garut",       flash: 1, quota: 45, quota_used: 40, sponsored: 0 },
        { id: 6,  name: "Skincare Herbal Bali — Paket Glow 3in1",    price: 129000, orig_price: 0,      img: U("1556228720-195a672e8a03"),  seed: "skincare", rating: "4.9", sold: "2rb+", city: "Denpasar",    flash: 0, quota: 0, quota_used: 0, sponsored: 1 },
        { id: 7,  name: "Kain Batik Tulis Pekalongan Motif Klasik",  price: 350000, orig_price: 0,      img: U("1445205170230-053b83016050"),seed: "batik",    rating: "4.8", sold: "850",  city: "Pekalongan",  flash: 0, quota: 0, quota_used: 0, sponsored: 1 },
        { id: 8,  name: "Pempek Palembang Frozen Original 1kg",      price: 98000,  orig_price: 0,      img: U("1569718212165-3a8278d5f624"),seed: "pempek",   rating: "4.8", sold: "5rb+", city: "Palembang",   flash: 0, quota: 0, quota_used: 0, sponsored: 0 },
        { id: 9,  name: "Hampers Anyaman Pandan Eksklusif",          price: 159000, orig_price: 0,      img: U("1549465220-1a8b9238cd48"),  seed: "hampers",  rating: "4.9", sold: "1rb+", city: "Yogyakarta",  flash: 0, quota: 0, quota_used: 0, sponsored: 0 },
        { id: 10, name: "Jam Tangan Kayu Etnik Handcrafted",         price: 275000, orig_price: 0,      img: U("1523275335684-37898b6baf30"),seed: "jam",      rating: "4.7", sold: "620",  city: "Bandung",     flash: 0, quota: 0, quota_used: 0, sponsored: 0 },
        { id: 11, name: "Paket Bumbu & Sambal Nusantara",            price: 75000,  orig_price: 0,      img: U("1596040033229-a9821ebd058d"),seed: "bumbu",    rating: "4.8", sold: "3rb+", city: "Manado",      flash: 0, quota: 0, quota_used: 0, sponsored: 0 },
      ],
      vouchers: [
        { id: "v1", vtype: "diskon",   icon: "solar:tag-price-bold",    title: "Diskon 25% s.d. Rp 50.000",    description: "Min. belanja Rp 100.000 · Semua kategori",          min_spend: 100000, percent: 25, flat: 0,     max_discount: 50000, code: null,        hidden: 0, quota_pct: 78, expiry: "Berakhir 2 hari lagi", warn: 1, source: "platform" },
        { id: "v2", vtype: "ongkir",   icon: "solar:scooter-bold",      title: "Gratis Ongkir se-Indonesia",   description: "Min. belanja Rp 50.000 · Maks. potongan Rp 40.000",  min_spend: 50000,  percent: 0,  flat: 0,     max_discount: 40000, code: null,        hidden: 0, quota_pct: 52, expiry: "s.d. 31 Des 2026", warn: 0, source: "platform" },
        { id: "v3", vtype: "cashback", icon: "solar:wallet-money-bold", title: "Cashback 10% NusaPoints",      description: "Maks. Rp 30.000 · Dikreditkan sebagai NusaPoints",   min_spend: 0,      percent: 10, flat: 0,     max_discount: 30000, code: null,        hidden: 0, quota_pct: 35, expiry: "s.d. 14 Des 2026", warn: 0, source: "platform" },
        { id: "v4", vtype: "diskon",   icon: "solar:bolt-bold",         title: "Ekstra Diskon Flash Sale 15%", description: "Min. belanja Rp 75.000 · Khusus periode Flash Sale", min_spend: 75000,  percent: 15, flat: 0,     max_discount: 60000, code: null,        hidden: 0, quota_pct: 91, expiry: "Berakhir 6 jam lagi", warn: 1, source: "platform" },
        { id: "v5", vtype: "ongkir",   icon: "solar:box-bold",          title: "Potongan Ongkir Rp 20.000",    description: "Min. belanja Rp 150.000 · Kurir reguler",            min_spend: 150000, percent: 0,  flat: 0,     max_discount: 20000, code: null,        hidden: 0, quota_pct: 40, expiry: "s.d. 20 Des 2026", warn: 0, source: "platform" },
        { id: "v6", vtype: "toko",     icon: "solar:shop-bold",         title: "Voucher Toko BatikAsli 20%",   description: "Min. Rp 200.000 · Hanya produk Toko BatikAsli",      min_spend: 200000, percent: 20, flat: 0,     max_discount: 80000, code: null,        hidden: 0, quota_pct: 18, expiry: "s.d. 31 Jan 2027", warn: 0, source: "seller", store: "Toko BatikAsli" },
        { id: "v7", vtype: "diskon",   icon: "solar:ticket-sale-bold",  title: "Diskon 12% s.d. Rp 40.000",    description: "Kode NUSA12 · Min. belanja Rp 80.000",               min_spend: 80000,  percent: 12, flat: 0,     max_discount: 40000, code: "NUSA12",    hidden: 1, quota_pct: 64, expiry: "s.d. 31 Des 2026", warn: 0, source: "platform" },
        { id: "v8", vtype: "cashback", icon: "solar:medal-star-bold",   title: "Cashback 15% UMKM Hebat",      description: "Kode UMKMHEBAT · Maks. Rp 50.000 · Produk UMKM",     min_spend: 0,      percent: 15, flat: 0,     max_discount: 50000, code: "UMKMHEBAT", hidden: 1, quota_pct: 22, expiry: "s.d. 15 Jan 2027", warn: 0, source: "platform" },
        { id: "rv1", vtype: "diskon",  icon: "solar:tag-price-bold",    title: "Voucher Diskon Rp 25.000 (Tukar Poin)",   description: "Min. belanja Rp 60.000",  min_spend: 60000,  percent: 0,  flat: 25000, max_discount: 25000, code: null, hidden: 1, quota_pct: 0, expiry: "30 hari sejak penukaran", warn: 0, source: "platform" },
        { id: "rv2", vtype: "ongkir",  icon: "solar:scooter-bold",      title: "Gratis Ongkir Rp 20.000 (Tukar Poin)",    description: "Min. belanja Rp 40.000",  min_spend: 40000,  percent: 0,  flat: 0,     max_discount: 20000, code: null, hidden: 1, quota_pct: 0, expiry: "30 hari sejak penukaran", warn: 0, source: "platform" },
        { id: "rv3", vtype: "diskon",  icon: "solar:sale-bold",         title: "Voucher Diskon Rp 50.000 (Tukar Poin)",   description: "Min. belanja Rp 150.000", min_spend: 150000, percent: 0,  flat: 50000, max_discount: 50000, code: null, hidden: 1, quota_pct: 0, expiry: "30 hari sejak penukaran", warn: 0, source: "platform" },
        { id: "rv4", vtype: "cashback",icon: "solar:wallet-money-bold", title: "Cashback 20% s.d. Rp 40.000 (Tukar Poin)",description: "Semua kategori",          min_spend: 0,      percent: 20, flat: 0,     max_discount: 40000, code: null, hidden: 1, quota_pct: 0, expiry: "30 hari sejak penukaran", warn: 0, source: "platform" },
      ],
      user_vouchers: {},        // id -> {status:'claimed'|'used', order_code}
      cart: [], next_cart_id: 1,
      orders: [],
      points_history: [
        { dir: "in",  icon: "solar:cart-large-2-bold",        title: "Belanja — Order #NB-88291",                date_label: "11 Des 2026 · Earn",  delta: 380 },
        { dir: "in",  icon: "solar:users-group-rounded-bold", title: "Referral — Budi S. bergabung & transaksi", date_label: "8 Des 2026 · Earn",   delta: 500 },
        { dir: "out", icon: "solar:ticket-sale-bold",         title: "Tukar Poin — Voucher Diskon Rp 25.000",    date_label: "1 Des 2026 · Redeem", delta: -2500 },
        { dir: "in",  icon: "solar:wallet-money-bold",        title: "Cashback 10% — Order #NB-87532",           date_label: "28 Okt 2026 · Earn",  delta: 1250 },
      ],
      campaigns: [
        { id: 1, name: "Skincare Glow 3in1 — Top Search",       product_id: 6, status: "Aktif",   bid: 900,  klik: 4218, ctr: "6,1%", konv: 214, cpa: "Rp 17.700", biaya: "Rp 3.796.200" },
        { id: 2, name: "Pempek Frozen 1kg — Kategori Kuliner",  product_id: 8, status: "Aktif",   bid: 750,  klik: 2967, ctr: "5,4%", konv: 163, cpa: "Rp 13.650", biaya: "Rp 2.225.250" },
        { id: 3, name: "Batik Tulis Premium — Harbolnas Boost", product_id: 7, status: "Aktif",   bid: 1100, klik: 1842, ctr: "4,9%", konv: 88,  cpa: "Rp 23.000", biaya: "Rp 2.026.200" },
        { id: 4, name: "Madu Sumbawa — Rekomendasi Beranda",    product_id: 2, status: "Dijeda",  bid: 650,  klik: 1105, ctr: "3,8%", konv: 41,  cpa: "Rp 17.500", biaya: "Rp 718.250" },
        { id: 5, name: "Kopi Gayo 500g — Kampanye 11.11",       product_id: 1, status: "Selesai", bid: 800,  klik: 5530, ctr: "7,2%", konv: 312, cpa: "Rp 14.180", biaya: "Rp 4.424.000" },
      ],
      next_campaign_id: 6,
      shop_vouchers: [
        { id: 1, name: "Diskon Toko 15%",               vtype: "Diskon", value: "15% maks Rp 30.000", min_label: "Rp 100.000", quota: 200, used: 64, status: "Aktif", catalog_id: null },
        { id: 2, name: "Gratis Ongkir Pelanggan Setia", vtype: "Ongkir", value: "Rp 20.000",          min_label: "Rp 75.000",  quota: 100, used: 88, status: "Aktif", catalog_id: null },
      ],
      next_shop_id: 3,
      notifications: [
        { icon: "solar:bolt-bold",                "title": "Flash Sale dimulai! Diskon s.d. 70%",           time_label: "Baru saja · In-app banner" },
        { icon: "solar:ticket-sale-bold",         "title": "Voucher Harbolnas 25% sudah bisa diklaim",      time_label: "2 jam lalu · Push notification" },
        { icon: "solar:shield-warning-bold",      "title": "Email blast tertunda — notifikasi dialihkan ke in-app (fallback otomatis, CR005)", time_label: "5 jam lalu · Fallback in-app" },
        { icon: "solar:wallet-money-bold",        "title": "Cashback 1.250 poin sudah masuk",               time_label: "Kemarin · Email (SendGrid)" },
        { icon: "solar:users-group-rounded-bold", "title": "Budi S. memakai kode referral-mu 🎉",           time_label: "2 hari lalu" },
      ],
      theme_campaigns: [
        { id: 1, name: "Harbolnas 12.12",        period: "12–14 Des 2026",      status: "Aktif",       desc: "Diskon s.d. 90% + voucher eksklusif & gratis ongkir nasional", joined: 1 },
        { id: 2, name: "Kampanye UMKM Lokal",    period: "Sepanjang Des 2026",  status: "Aktif",       desc: "Sorotan produk UMKM pilihan dari Sabang sampai Merauke",       joined: 1 },
        { id: 3, name: "Lebaran Sale",           period: "Maret 2027",          status: "Akan Datang", desc: "Kampanye besar Ramadan & Idul Fitri",                          joined: 0 },
        { id: 4, name: "Hari Batik Nasional",    period: "2 Okt 2026",          status: "Berakhir",    desc: "Promo produk batik & wastra nusantara",                        joined: 0 },
      ],
      next_theme_id: 5,
    };
  }

  /* ---------------- load / save dengan cadangan ganda ---------------- */
  let db = null;

  function valid(d) {
    return d && d.version === 3 && Array.isArray(d.products) && Array.isArray(d.vouchers) && d.user;
  }

  /* lengkapi field baru untuk data lama (kompatibilitas mundur tanpa hapus data) */
  function ensureShape() {
    const s = seed();
    if (!Array.isArray(db.theme_campaigns)) db.theme_campaigns = s.theme_campaigns;
    if (typeof db.next_theme_id !== "number")
      db.next_theme_id = db.theme_campaigns.reduce((m, c) => Math.max(m, c.id), 0) + 1;
    if (!Array.isArray(db.notifications)) db.notifications = s.notifications;
  }

  function load() {
    for (const k of [KEY, BACKUP]) {
      try {
        const d = JSON.parse(localStorage.getItem(k));
        if (valid(d)) { db = d; ensureShape(); if (k === BACKUP) persist(); return; }
      } catch (e) { /* lanjut ke cadangan */ }
    }
    db = seed();
    persist();
  }

  function persist() {
    const s = JSON.stringify(db);
    try {
      localStorage.setItem(KEY, s);
      localStorage.setItem(BACKUP, s);   // salinan kedua — bila satu rusak, satunya selamat
    } catch (e) { console.error("Gagal menyimpan data:", e); }
  }

  load();
  window.addEventListener("beforeunload", persist);

  /* ---------------- helpers ---------------- */
  const err = msg => { const e = new Error(msg); e.handled = true; return e; };
  const cartSubtotal = () => db.cart.reduce((s, c) => {
    const p = db.products.find(p => p.id === c.product_id);
    return s + (p ? p.price * c.qty : 0);
  }, 0);
  const cartCount = () => db.cart.reduce((s, c) => s + c.qty, 0);
  const vStatus = id => db.user_vouchers[id]?.status || null;

  /* produk dengan flag sponsored dinamis: iklan NusaAds aktif → tampil "Sponsored" */
  function productsView() {
    return db.products.map(p => ({
      ...p,
      sponsored: p.sponsored || db.campaigns.some(c => c.product_id === p.id && c.status === "Aktif") ? 1 : 0,
    }));
  }

  /* rule engine: validasi & hitung potongan voucher */
  function computeVoucher(v, subtotal, shipping) {
    const st = vStatus(v.id);
    if (st !== "claimed") return { eligible: false, reason: st ? "Sudah terpakai" : "Belum diklaim", discount: 0, ship_discount: 0, cashback: 0 };
    if (subtotal < v.min_spend) return { eligible: false, reason: `Min. belanja ${fmtRp(v.min_spend)} (kurang ${fmtRp(v.min_spend - subtotal)})`, discount: 0, ship_discount: 0, cashback: 0 };
    if (v.vtype === "diskon" || v.vtype === "toko") {
      let d = v.flat ? v.flat : Math.floor(subtotal * v.percent / 100);
      if (v.max_discount) d = Math.min(d, v.max_discount);
      return { eligible: true, reason: "", discount: d, ship_discount: 0, cashback: 0 };
    }
    if (v.vtype === "ongkir") {
      return { eligible: true, reason: "", discount: 0, ship_discount: Math.min(shipping, v.max_discount || shipping), cashback: 0 };
    }
    if (v.vtype === "cashback") {
      let cb = Math.floor(subtotal * v.percent / 100);
      if (v.max_discount) cb = Math.min(cb, v.max_discount);
      return { eligible: true, reason: "", discount: 0, ship_discount: 0, cashback: cb };
    }
    return { eligible: false, reason: "Tipe tidak dikenal", discount: 0, ship_discount: 0, cashback: 0 };
  }

  const REDEEM_ITEMS = [
    { id: "r1", cost: 2500, voucher: "rv1", icon: "solar:tag-price-bold",    title: "Voucher Diskon Rp 25.000" },
    { id: "r2", cost: 1500, voucher: "rv2", icon: "solar:scooter-bold",      title: "Gratis Ongkir Rp 20.000" },
    { id: "r3", cost: 4500, voucher: "rv3", icon: "solar:sale-bold",         title: "Voucher Diskon Rp 50.000" },
    { id: "r4", cost: 3000, voucher: "rv4", icon: "solar:wallet-money-bold", title: "Cashback 20% s.d. Rp 40.000" },
  ];

  /* ---------------- API (dipanggil lewat NB.api) ---------------- */
  const api = {
    bootstrap() {
      return { user: db.user, cartCount: cartCount(), notifications: db.notifications };
    },

    products() { return productsView(); },

    vouchers() {
      return db.vouchers
        .filter(v => !(v.hidden && !vStatus(v.id)))
        .map(v => {
          const status = vStatus(v.id) || "available";
          const out = { ...v, status };
          if (status === "claimed") {
            const r = computeVoucher(v, cartSubtotal(), SHIPPING_FLAT);
            out.eligible = r.eligible; out.reason = r.reason;
          }
          return out;
        });
    },

    claim({ id }) {
      const v = db.vouchers.find(v => v.id === id);
      if (!v) throw err("Voucher tidak ditemukan");
      if (vStatus(id)) throw err("Voucher sudah diklaim");
      db.user_vouchers[id] = { status: "claimed" };
      persist();
      return { ok: true, message: `Voucher “${v.title}” berhasil diklaim!` };
    },

    code({ code }) {
      code = (code || "").trim().toUpperCase();
      const v = db.vouchers.find(v => v.code === code);
      if (!v) throw err(`Kode “${code}” tidak ditemukan / kedaluwarsa`);
      if (vStatus(v.id)) throw err("Kode ini sudah pernah dipakai");
      db.user_vouchers[v.id] = { status: "claimed" };
      persist();
      return { ok: true, message: `Kode ${code} valid — voucher masuk ke Voucher Saya! 🎉` };
    },

    cartGet() {
      const items = db.cart.map(c => {
        const p = db.products.find(p => p.id === c.product_id) || {};
        return { id: c.id, qty: c.qty, pid: p.id, name: p.name, price: p.price, orig_price: p.orig_price, img: p.img, seed: p.seed, flash: p.flash };
      });
      return { items, subtotal: cartSubtotal(), count: cartCount(), shipping: items.length ? SHIPPING_FLAT : 0 };
    },

    cartAdd({ product_id }) {
      const p = db.products.find(p => p.id === product_id);
      if (!p) throw err("Produk tidak ditemukan");
      const ex = db.cart.find(c => c.product_id === product_id);
      if (ex) ex.qty += 1;
      else db.cart.push({ id: db.next_cart_id++, product_id, qty: 1 });
      persist();
      return { ok: true, cartCount: cartCount(), message: `“${p.name}” masuk keranjang` };
    },

    cartPatch({ id, qty }) {
      qty = Math.max(0, parseInt(qty, 10) || 0);
      if (qty === 0) db.cart = db.cart.filter(c => c.id !== id);
      else { const c = db.cart.find(c => c.id === id); if (c) c.qty = qty; }
      persist();
      return { ok: true };
    },

    cartDelete(id) {
      db.cart = db.cart.filter(c => c.id !== Number(id));
      persist();
      return { ok: true };
    },

    preview({ voucher_id }) {
      const subtotal = cartSubtotal();
      const shipping = db.cart.length ? SHIPPING_FLAT : 0;
      const options = db.vouchers
        .filter(v => vStatus(v.id) === "claimed")
        .map(v => ({ ...v, ...computeVoucher(v, subtotal, shipping) }));
      let d = 0, sd = 0, cb = 0, vt = null;
      if (voucher_id) {
        const v = db.vouchers.find(v => v.id === voucher_id);
        if (v) {
          const r = computeVoucher(v, subtotal, shipping);
          if (!r.eligible) throw err("Voucher tidak bisa dipakai: " + r.reason);
          ({ discount: d, ship_discount: sd, cashback: cb } = r);
          vt = v.title;
        }
      }
      return {
        subtotal, shipping, discount: d, ship_discount: sd,
        cashback_rp: cb, cashback_points: Math.floor(cb / 10),
        grand: subtotal - d + shipping - sd,
        points_earned: Math.floor(subtotal / 1000), voucher_title: vt, options,
      };
    },

    checkout({ voucher_id }) {
      if (!db.cart.length) throw err("Keranjang kosong — pilih barang dulu");
      const subtotal = cartSubtotal();
      const shipping = SHIPPING_FLAT;
      let d = 0, sd = 0, cb = 0, vt = null;
      if (voucher_id) {
        const v = db.vouchers.find(v => v.id === voucher_id);
        if (!v) throw err("Voucher tidak ditemukan");
        const r = computeVoucher(v, subtotal, shipping);
        if (!r.eligible) throw err("Voucher tidak bisa dipakai: " + r.reason);
        ({ discount: d, ship_discount: sd, cashback: cb } = r);
        vt = v.title;
      }
      const grand = subtotal - d + shipping - sd;
      const earned = Math.floor(subtotal / 1000);
      const cbPts = Math.floor(cb / 10);
      const code = "NB-" + Date.now().toString().slice(-9);
      const items = db.cart.map(c => {
        const p = db.products.find(p => p.id === c.product_id) || {};
        if (p.flash) p.quota_used = Math.min(p.quota, p.quota_used + c.qty);
        return { name: p.name, price: p.price, qty: c.qty };
      });
      db.orders.unshift({
        code, items, subtotal, discount: d, shipping, ship_discount: sd, grand,
        voucher_id: voucher_id || null, voucher_title: vt,
        points_earned: earned, cashback_points: cbPts, created_at: nowLabel(),
      });
      db.cart = [];
      if (voucher_id) db.user_vouchers[voucher_id] = { status: "used", order_code: code };
      db.user.points += earned + cbPts;
      db.points_history.unshift({ dir: "in", icon: "solar:cart-large-2-bold", title: `Belanja — Order #${code}`, date_label: nowLabel() + " · Earn", delta: earned });
      if (cbPts) db.points_history.unshift({ dir: "in", icon: "solar:wallet-money-bold", title: `Cashback voucher — Order #${code}`, date_label: nowLabel() + " · Earn", delta: cbPts });
      persist();
      return { ok: true, order: { code, subtotal, discount: d, shipping, ship_discount: sd, grand, voucher_title: vt, points_earned: earned, cashback_points: cbPts } };
    },

    orders() { return db.orders.slice(0, 10); },

    points() {
      return {
        user: db.user,
        history: db.points_history.slice(0, 12),
        redeemItems: REDEEM_ITEMS.map(r => ({ ...r, taken: !!vStatus(r.voucher) })),
      };
    },

    redeem({ id }) {
      const item = REDEEM_ITEMS.find(r => r.id === id);
      if (!item) throw err("Item tidak ditemukan");
      if (vStatus(item.voucher)) throw err("Voucher penukaran ini sudah kamu miliki");
      if (db.user.points < item.cost) throw err("Poin belum cukup untuk penukaran ini");
      db.user.points -= item.cost;
      db.user_vouchers[item.voucher] = { status: "claimed" };
      db.points_history.unshift({ dir: "out", icon: "solar:ticket-sale-bold", title: `Tukar Poin — ${item.title}`, date_label: nowLabel() + " · Redeem", delta: -item.cost });
      persist();
      return { ok: true, message: `Penukaran berhasil! “${item.title}” ada di Voucher Saya.` };
    },

    /* ---------- seller: kampanye NusaAds ---------- */
    campaignsGet() { return [...db.campaigns].sort((a, b) => b.id - a.id); },

    campaignCreate({ name, bid, budget, placement, product_id }) {
      if (!name || !bid || !budget) throw err("Lengkapi nama, bid CPC, dan anggaran");
      db.campaigns.push({
        id: db.next_campaign_id++, name: `${name} — ${placement || "Top Search"}`,
        product_id: Number(product_id) || null, status: "Aktif",
        bid: Number(bid), klik: 0, ctr: "0,0%", konv: 0, cpa: "—", biaya: "Rp 0",
      });
      persist();
      return { ok: true, message: `Kampanye “${name}” diluncurkan! Produk kini tampil “Sponsored” di beranda 🚀` };
    },

    campaignToggle({ id }) {
      const c = db.campaigns.find(c => c.id === id);
      if (!c) throw err("Kampanye tidak ditemukan");
      c.status = c.status === "Aktif" ? "Dijeda" : "Aktif";
      persist();
      return { ok: true, status: c.status, message: `Kampanye ${c.status === "Aktif" ? "diaktifkan" : "dijeda"}.` };
    },

    campaignDelete(id) {
      db.campaigns = db.campaigns.filter(c => c.id !== Number(id));
      persist();
      return { ok: true, message: "Kampanye dihapus." };
    },

    /* ---------- seller: voucher toko → otomatis tampil di katalog pembeli ---------- */
    shopVouchersGet() { return [...db.shop_vouchers].sort((a, b) => b.id - a.id); },

    shopVoucherCreate({ name, vtype, percent, maxRp, min, quota }) {
      percent = Number(percent) || 0; maxRp = Number(maxRp) || 0;
      min = Number(min) || 0; quota = Number(quota) || 0;
      if (!name || !maxRp || !quota) throw err("Lengkapi nama, nilai potongan, dan kuota");
      const value = percent ? `${percent}% maks ${fmtRp(maxRp)}` : fmtRp(maxRp);
      const catalogId = "sv" + db.next_shop_id;
      const typeMap = { Diskon: "diskon", Ongkir: "ongkir", Cashback: "cashback" };
      const iconMap = { Diskon: "solar:tag-price-bold", Ongkir: "solar:scooter-bold", Cashback: "solar:wallet-money-bold" };
      // 1) entri pengelolaan di Seller Center
      db.shop_vouchers.push({ id: db.next_shop_id, name, vtype, value, min_label: min ? fmtRp(min) : "Tanpa minimum", quota, used: 0, status: "Aktif", catalog_id: catalogId });
      // 2) entri katalog yang langsung bisa diklaim pembeli di Beranda & halaman Voucher
      db.vouchers.push({
        id: catalogId, vtype: typeMap[vtype] || "diskon", icon: iconMap[vtype] || "solar:tag-price-bold",
        title: name, description: `${value}${min ? ` · Min. belanja ${fmtRp(min)}` : ""} · Kuota ${quota}`,
        min_spend: min, percent, flat: percent ? 0 : maxRp, max_discount: maxRp,
        code: null, hidden: 0, quota_pct: 0, expiry: "s.d. 31 Des 2026", warn: 0,
        source: "seller", store: "Toko Saya",
      });
      db.next_shop_id++;
      persist();
      return { ok: true, message: `Voucher “${name}” diterbitkan & langsung tayang di Beranda + halaman Voucher pembeli! 🎟️` };
    },

    shopVoucherDelete(id) {
      const v = db.shop_vouchers.find(v => v.id === Number(id));
      if (v && v.catalog_id) {
        db.vouchers = db.vouchers.filter(x => x.id !== v.catalog_id);
        delete db.user_vouchers[v.catalog_id];
      }
      db.shop_vouchers = db.shop_vouchers.filter(v => v.id !== Number(id));
      persist();
      return { ok: true, message: "Voucher toko dihapus." };
    },

    /* ---------- seller: Flash Sale → tayang di Beranda pembeli ---------- */
    flashGet() {
      return db.products.filter(p => p.flash).map(p => ({
        ...p,
        left: Math.max(0, p.quota - p.quota_used),
        pct: p.quota ? Math.round(p.quota_used / p.quota * 100) : 0,
      }));
    },

    flashAdd({ product_id, price, quota }) {
      const p = db.products.find(p => p.id === Number(product_id));
      if (!p) throw err("Produk tidak ditemukan");
      if (p.flash) throw err("Produk ini sudah ada di Flash Sale");
      price = Number(price) || 0; quota = Number(quota) || 0;
      if (!price || !quota) throw err("Lengkapi harga flash & kuota");
      if (price >= p.price) throw err(`Harga flash harus di bawah harga normal (${fmtRp(p.price)})`);
      p.orig_price = (p.orig_price && p.orig_price > price) ? p.orig_price : p.price;
      p.price = price; p.flash = 1; p.quota = quota; p.quota_used = 0;
      persist();
      return { ok: true, message: `“${p.name}” masuk Flash Sale & langsung tayang di Beranda ⚡` };
    },

    flashUpdate({ id, quota }) {
      const p = db.products.find(p => p.id === Number(id));
      if (!p || !p.flash) throw err("Produk Flash Sale tidak ditemukan");
      quota = Number(quota) || 0;
      if (quota < p.quota_used) throw err(`Kuota tak boleh di bawah yang sudah terjual (${p.quota_used})`);
      p.quota = quota;
      persist();
      return { ok: true, message: "Kuota Flash Sale diperbarui." };
    },

    flashRemove(id) {
      const p = db.products.find(p => p.id === Number(id));
      if (p) {
        if (p.orig_price) { p.price = p.orig_price; p.orig_price = 0; }
        p.flash = 0; p.quota = 0; p.quota_used = 0;
      }
      persist();
      return { ok: true, message: "Produk dikeluarkan dari Flash Sale." };
    },

    /* ---------- seller: Kampanye Tematik ---------- */
    themesGet() { return [...db.theme_campaigns].sort((a, b) => b.id - a.id); },

    themeToggle({ id }) {
      const c = db.theme_campaigns.find(c => c.id === Number(id));
      if (!c) throw err("Kampanye tidak ditemukan");
      c.joined = c.joined ? 0 : 1;
      persist();
      return { ok: true, joined: c.joined, message: `Toko ${c.joined ? "terdaftar ke" : "keluar dari"} kampanye “${c.name}”.` };
    },

    themeCreate({ name, period, desc }) {
      if (!name) throw err("Nama kampanye wajib diisi");
      db.theme_campaigns.push({ id: db.next_theme_id++, name, period: period || "—", status: "Aktif", desc: desc || "", joined: 1 });
      db.notifications.unshift({ icon: "solar:fire-bold", title: `Kampanye “${name}” dimulai — cek promonya!`, time_label: "Baru saja · In-app banner" });
      persist();
      return { ok: true, message: `Kampanye tematik “${name}” dibuat & dipublikasikan ke pembeli 🔥` };
    },

    themeDelete(id) {
      db.theme_campaigns = db.theme_campaigns.filter(c => c.id !== Number(id));
      persist();
      return { ok: true, message: "Kampanye tematik dihapus." };
    },

    /* ---------- seller: Notifikasi Promosi → tampil di lonceng pembeli ---------- */
    notifsGet() { return db.notifications.map((n, idx) => ({ ...n, idx })); },

    notifCreate({ title, channel }) {
      if (!title) throw err("Isi pesan notifikasi dulu");
      const ch = channel || "In-app banner";
      const iconMap = { "In-app banner": "solar:bell-bing-bold", "Push notification": "solar:smartphone-bold", "Email blast": "solar:letter-bold" };
      db.notifications.unshift({ icon: iconMap[ch] || "solar:bell-bing-bold", title, time_label: `Baru saja · ${ch}` });
      persist();
      return { ok: true, message: `Notifikasi promosi terkirim ke pembeli via ${ch} 🔔` };
    },

    notifDelete(idx) {
      idx = Number(idx);
      if (idx >= 0 && idx < db.notifications.length) db.notifications.splice(idx, 1);
      persist();
      return { ok: true, message: "Notifikasi dihapus." };
    },

    /* ---------- utilitas data ---------- */
    reset() {
      db = seed();
      persist();
      return { ok: true, message: "Data demo direset ke kondisi awal." };
    },

    exportData() {
      return JSON.stringify(db, null, 2);
    },

    importData(text) {
      const d = JSON.parse(text);
      if (!valid(d)) throw err("File cadangan tidak valid");
      db = d;
      persist();
      return { ok: true, message: "Data berhasil dipulihkan dari cadangan." };
    },
  };

  return { api, fmtRp };
})();
