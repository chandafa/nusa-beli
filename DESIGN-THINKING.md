# Penerapan 4 Elemen Design Thinking — Prototype NusaBeli Area 6

Dokumen ini menjelaskan bagaimana perbaikan website prototype Area 6 (Promotion, Voucher &
Loyalty Program System) dilakukan menggunakan empat elemen design thinking, mengacu pada
RFP NusaBeli (NB/RFP/001/2026 — Area 6), Project Charter, Scope Management Plan, dan Final
Report (FR/NB6/2026) Kelompok 5 Kelas C.

---

## 1. Empathize — Memahami Pengguna

Dua persona utama diidentifikasi dari dokumen RFP dan Final Report:

| Persona | Kebutuhan | Frustrasi yang dihindari |
|---|---|---|
| **Pembeli** (pengguna marketplace) | Belanja hemat dengan voucher, flash sale, dan poin; tahu kapan promo berakhir | Voucher tidak jelas syaratnya; tidak tahu kenapa voucher tidak bisa dipakai; alur klaim → pakai membingungkan |
| **Seller UMKM** | Mempromosikan produk (NusaAds), menerbitkan voucher toko, memantau efektivitas promosi | Tidak tahu apakah biaya promosi menghasilkan (ROI); pengelolaan kampanye rumit |

Empati diwujudkan dalam: countdown nyata pada flash sale (urgensi terlihat), sisa kuota
ditampilkan ("Tersisa 9 — segera habis!"), dan syarat voucher ditulis lengkap pada setiap kartu.

## 2. Define — Merumuskan Masalah

Dari evaluasi prototype versi pertama, dirumuskan masalah inti:

1. **"Pakai voucher" tidak punya konteks** — voucher bisa "dipakai" tanpa ada barang,
   padahal di e-commerce nyata voucher diterapkan pada keranjang saat checkout (sesuai RFP
   Area 4: *"alur checkout: … penerapan kode voucher, konfirmasi pesanan, pembayaran"*).
2. **Data tidak persisten** — interaksi tersimpan di localStorage browser, bukan basis data,
   sehingga tidak menggambarkan sistem CRUD sebenarnya.
3. **Alasan kegagalan tidak dikomunikasikan** — pengguna tidak diberi tahu *mengapa* sebuah
   voucher tidak memenuhi syarat (rule engine tidak transparan).

## 3. Ideate — Merancang Solusi

| Masalah | Solusi yang dipilih |
|---|---|
| Alur voucher tanpa konteks | Alur e-commerce 3 langkah dengan **stepper visual**: ① Pilih Barang → ② Pilih Voucher → ③ Bayar & Dapat Poin. Tombol "Pakai" pada voucher mengarahkan ke keranjang; bila keranjang kosong, muncul dialog "Pilih barang dulu" |
| Data tidak persisten | **Backend Python + SQLite** (`server.py` + `nusabeli.db`): produk, voucher, keranjang, pesanan, poin, kampanye NusaAds, dan voucher toko semuanya CRUD ke basis data |
| Rule engine tidak transparan | Endpoint `checkout/preview` menghitung kelayakan SETIAP voucher yang diklaim dan menampilkan alasannya — mis. *"Min. belanja Rp 100.000 (kurang Rp 23.500)"* — voucher yang tidak layak tampak redup dan tidak bisa dipilih |
| Penempatan komponen membingungkan | Pola tata letak Tokopedia yang sudah dikenal pengguna: header lengket (logo–pencarian–keranjang–notifikasi–profil), akses cepat di bawah header, ringkasan belanja selalu di kanan, CTA primer selalu hijau |

## 4. Prototype (+ Uji)

Solusi diimplementasikan sebagai prototype fungsional (high-fidelity, interaktif):

- 5 halaman: Beranda, Voucher Saya, Keranjang & Checkout, NusaPoints & Referral, Seller Center
- Seluruh 8 fitur RFP Area 6 berfungsi: manajemen voucher (klaim/kode/pakai), flash sale
  (countdown + kuota berkurang setelah pembelian), kampanye tematik (carousel Harbolnas),
  NusaAds (CRUD kampanye CPC), NusaPoints (earn 1 poin/Rp1.000 + tukar poin) & referral,
  notifikasi promosi (dropdown lonceng), dashboard analitik promosi, dan REST API
  (`/api/...`) sebagai padanan "RESTful API Area 6"
- Pengujian otomatis end-to-end dengan Playwright meniru perilaku pengguna nyata:
  klaim → tambah keranjang → pilih voucher → checkout → poin bertambah → voucher berstatus
  "Terpakai" → data tersimpan di `nusabeli.db`

---

## Iterasi 2 — Perbaikan Halaman Voucher & NusaPoints

Design thinking bersifat iteratif; setelah pengujian prototype pertama, siklus diulang:

**Empathize** — Pengamatan pemakaian menemukan dua friksi: (1) kartu voucher yang sudah
diklaim menampilkan terlalu banyak elemen dalam satu baris hingga keluar batas kartu;
(2) voucher yang *dimiliki pengguna* dan voucher yang *masih ditawarkan* (oleh platform
maupun seller) tercampur dalam satu daftar — di e-commerce pada umumnya keduanya terpisah.

**Define** — (1) Hierarki aksi pada kartu voucher tidak jelas (dua tombol + satu chip
berebut satu baris); (2) tidak ada pemisahan kepemilikan voucher; (3) pada halaman poin,
pengguna yang poinnya kurang hanya melihat tombol mati tanpa tahu berapa poin lagi yang
dibutuhkan dan harus berbuat apa.

**Ideate** — (1) Satu kartu = satu aksi utama: tombol "Pakai di Keranjang" dibuat satu
baris penuh di bawah kartu, status "✓ Diklaim"/"Terpakai" menjadi tag kecil, baris chip
dibuat bisa melipat (flex-wrap); (2) halaman voucher dipecah tiga bagian — **Voucher Saya**
(siap dipakai), **Klaim Voucher Baru** (dengan filter tipe, dan label sumber "Voucher Resmi
NusaBeli" vs "Voucher Seller"), dan **Sudah Terpakai**; (3) halaman poin: penukaran menjadi
panel utama selebar halaman, item diurutkan dari yang bisa ditukar, item yang belum
terjangkau menampilkan progress bar + "Kurang X poin lagi" + tombol "Kumpulkan Poin",
dan setiap cara mendapatkan poin diberi tombol aksi langsung (Belanja / Klaim Voucher /
Ajak Teman / Tulis Ulasan).

**Prototype + Uji** — Perubahan diimplementasikan dan diuji ulang otomatis (Playwright):
tidak ada elemen yang keluar batas kartu, ketiga bagian voucher terpisah, dan alur tukar
poin dapat diselesaikan tanpa kebingungan.

---

## Iterasi 3 — Penyimpanan localStorage & Integrasi Data Seller → Pembeli

**Perubahan arsitektur:** penyimpanan dipindahkan dari SQLite (server Python) ke
**localStorage** (`assets/store.js`) agar prototype dapat dibuka langsung tanpa
menjalankan server — cukup double-click `index.html`. Seluruh logika (rule engine,
checkout, CRUD kampanye & voucher toko) tetap berjalan penuh di sisi browser.

**Ketahanan data** (agar tidak mudah hilang meski memakai localStorage):
1. **Simpan ganda** — setiap perubahan ditulis ke dua kunci (`primary` + `backup`);
   bila salah satu rusak, data otomatis dipulihkan dari salinannya (teruji).
2. **Validasi saat muat** — struktur data diperiksa sebelum dipakai.
3. **Cadangkan / Pulihkan** — pengguna dapat mengunduh seluruh data sebagai file JSON
   dan memulihkannya kapan saja (tautan di footer setiap halaman).

**Integrasi seller → pembeli:** voucher yang diterbitkan seller kini otomatis tayang
sebagai voucher yang dapat diklaim di Beranda dan halaman Voucher (berlabel
"Voucher Seller · Toko Saya"), dan produk yang diiklankan lewat kampanye NusaAds aktif
otomatis menampilkan badge "Sponsored · NusaAds" di beranda — sesuai perilaku
marketplace sungguhan.

---

*Kelompok 5 — Kelas C · Praktikum Manajemen Proyek · Teknik Informatika Unpas · 2026*
