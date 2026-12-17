# WEALTH ROOM

**Your Assets. Your Wealth. Your Future.** — dashboard pengelolaan kekayaan pribadi: emas, elektronik, kendaraan, properti, fashion, dan aset lain dalam satu tempat.

Stack: React 18 + Vite 5 + TypeScript + Tailwind CSS 3, Recharts, Lucide, date-fns, lottie-react. Netlify Functions untuk harga emas.

## Menjalankan lokal

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit test kalkulasi (valuation, depresiasi, zakat, alert)
npm run typecheck  # pemeriksaan TypeScript
npm run build      # build produksi ke dist/
```

Untuk menguji Netlify Function secara lokal: `npm i -g netlify-cli` lalu `netlify dev`.

## Deploy ke Netlify lewat GitHub

1. Buat repository baru di GitHub, lalu push isi folder ini:
   `git init && git add . && git commit -m "WEALTH ROOM v1" && git branch -M main && git remote add origin <url-repo> && git push -u origin main`
2. Di Netlify: **Add new site → Import an existing project → GitHub**, pilih repo.
3. Pengaturan build sudah terbaca dari `netlify.toml`: build command `npm run build`, publish directory `dist`, functions `netlify/functions`, Node 20. SPA redirect `/* → /index.html` sudah ada.
4. (Opsional) **Site configuration → Environment variables**: isi variabel di bawah, lalu **Deploys → Trigger deploy**.
5. Uji setelah deploy: buka setiap menu, tambah satu aset & satu transaksi emas, refresh halaman (data harus tetap ada), dan buka `/.netlify/functions/gold-price?product=antam` untuk melihat status API harga.

## Environment variables (server-side saja)

| Nama | Wajib | Keterangan |
|---|---|---|
| `GOLD_PRICE_API_URL` | Untuk harga otomatis | Endpoint penyedia harga emas berlisensi. `{product}` diganti `antam`/`ubs`/`pegadaian`. Respons JSON harus memuat harga per gram dengan field `sell` & `buyback` (atau `harga_jual` & `harga_buyback`, juga di dalam `data`). |
| `GOLD_PRICE_API_KEY` | Tergantung penyedia | Dikirim sebagai `Authorization: Bearer <key>`. Tidak pernah dikirim ke browser. |
| `GOLD_PRICE_SOURCE_NAME` | Tidak | Nama sumber yang tampil di aplikasi. |

Jangan memberi prefix `VITE_` pada variabel ini agar tidak masuk ke bundle frontend.

## Arsitektur singkat

- `src/lib/valuation.ts` — **satu-satunya mesin perhitungan**: depresiasi (garis lurus & saldo menurun, pecahan tahun = hari/365,25, tidak pernah < 0 / nilai sisa), nilai pasar manual, nilai emas (berat × buyback produk yang sama), ringkasan kekayaan, alert harga, progres target.
- `src/lib/zakat.ts` — nisab 85 gr emas murni, 2,5%, haul ±354 hari; membedakan belum nisab / nisab tanpa haul / haul berjalan / haul terpenuhi.
- `src/lib/store.ts` — state + aksi CRUD, log aktivitas, snapshot harian, disimpan di `localStorage`.
- `netlify/functions/gold-price.mjs` — adapter harga emas (tanpa scraping).
- `supabase/schema.sql` — skema PostgreSQL + RLS untuk sinkronisasi lintas perangkat (belum dihubungkan ke frontend).

Rumus: Total Wealth = nilai emas + nilai aset tambahan. Total P/L = Total Wealth − modal dari aset yang sudah bisa dinilai. Aset yang belum bisa dinilai (mis. harga emas produknya belum ada) ditandai dan tidak dihitung.

## Harga Antam dari berita (tanpa API berbayar)

Di halaman **Emas & Logam Mulia**, tombol **Perbarui harga** memanggil `netlify/functions/news-price.mjs`, yang mencari judul berita terbaru ("harga emas antam hari ini", "harga buyback emas antam hari ini") lewat RSS Google News, lalu mengambil angka harga per gram dari judul yang memuatnya. Tidak ada pembaruan otomatis saat halaman dibuka.

- Hasil **selalu ditampilkan untuk dikonfirmasi** (bisa diedit) sebelum disimpan, lengkap dengan daftar berita sumbernya.
- Hanya judul yang memuat angka yang terbaca; banyak judul tidak memuat angka, jadi kadang hasilnya "tidak ditemukan" dan perlu input manual.
- Angka yang jauh di luar ±20% dari harga terakhir, angka "rekor/tertinggi", selisih kecil, dan produk lain (Pegadaian, UBS, Galeri 24) diabaikan.
- Jika `GOLD_PRICE_API_URL` sudah diisi, API dipakai lebih dulu dan berita menjadi cadangan.

## Batasan yang perlu diketahui

- **Penyimpanan**: data tersimpan di browser perangkat (localStorage), tidak sinkron antar perangkat. Gunakan ekspor JSON di Pengaturan untuk cadangan. Integrasi Supabase + login adalah fase berikutnya; skemanya sudah tersedia.
- **Harga emas**: tanpa `GOLD_PRICE_API_URL`, aplikasi tidak mengambil harga otomatis dan meminta input manual. Tidak ada harga fiktif — harga demo diberi label DEMO.
- **Price alert**: diperiksa setiap kali harga baru tersimpan saat aplikasi terbuka. Pemeriksaan terjadwal ketika aplikasi ditutup butuh Netlify Scheduled Function + database + push notification, belum dibuat.
- **Grafik performa**: dibentuk dari snapshot harian nyata (satu per hari aplikasi dibuka). Data demo tidak membentuk histori.
- **Lottie**: komponen siap, tetapi belum ada file animasi; yang tampil fallback SVG/CSS. Lihat `src/animations/README.md`.
- Nilai depresiasi adalah estimasi nilai buku, bukan harga jual pasar. Zakat tracker adalah alat bantu, bukan fatwa.
