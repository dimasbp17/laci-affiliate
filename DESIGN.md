# DESIGN.md — Kontrak Desain Laci (v2)

Dokumen ini adalah aturan desain yang WAJIB diikuti untuk semua UI di Laci. v2 menggantikan v1 seluruhnya.

**Masalah v1 yang harus dihindari:** hasilnya terlihat seperti template dashboard shadcn bawaan, yaitu deretan kartu putih ber-border yang sama semua, angka polos, grafik generik, dan tidak ada yang menandakan "ini aplikasi Laci". Laci harus tetap bersih dan polos (tanpa maskot/ilustrasi), tapi punya **karakter** yang jelas.

Basis teknis mengikuti Kocek (shadcn/ui, Tailwind 4, React). **Identitas visual Laci harus berbeda dari Kocek:** Kocek memakai aksen oranye-cokelat, latar krem, maskot kantong, dan font Plus Jakarta Sans. Laci tidak memakai satu pun dari itu. Dari Kocek hanya boleh diambil struktur kode dan komponen shadcn.

---

## 1. Arah visual: "laci arsip"

Laci adalah lemari arsip konten. Karakternya datang dari metafora **arsip/kartu indeks**, diterapkan secara halus:

- **Label laci.** Setiap seksi punya label kecil bergaya etiket arsip: nomor + nama, huruf mono kapital, mis. `01 · ANTRIAN POSTING`. Ini tanda tangan visual Laci.
- **Kartu indeks.** Kartu penting (produk, hasil cek) punya "tab" kecil di tepi atas kiri, seperti tab map arsip, berisi kode atau status.
- **Kode produk sebagai identitas.** ID produk ditampilkan dalam font mono (`123456 · 987654321`), seperti nomor arsip. Ini membuat fitur cek duplikat terasa "resmi".
- **Tinta di atas kertas.** Latar abu kertas yang sangat terang, permukaan putih, aksen biru tinta. Kontras dibangun dari lapisan permukaan, bukan dari border di mana-mana.
- **Konten adalah bintangnya.** Thumbnail video 9:16 tampil besar dan sering. Halaman tanpa thumbnail terasa kosong; utamakan menampilkan konten nyata.

Kalimat uji: *"Kalau logo dan nama disembunyikan, apakah layar ini masih terasa seperti Laci, bukan template admin?"* Jika tidak, desainnya belum selesai.

---

## 2. Prinsip

1. **HP dulu.** Desain untuk lebar 360–430px, lalu diperluas ke desktop.
2. **Tugas utama di depan.** Beranda bukan papan statistik; beranda adalah tempat bekerja: tempel link, lihat antrian, lanjut posting. Statistik itu pendukung.
3. **Hierarki tegas.** Setiap layar punya satu elemen dominan yang jelas lebih besar/kontras dari yang lain. Jangan menyusun elemen setara berderet-deret.
4. **Variasi bentuk permukaan.** Jangan semua blok berupa kartu ber-border dengan padding sama. Campur: panel berwarna (tint), strip tanpa kartu, daftar dengan pemisah, grid thumbnail tanpa bingkai.
5. **Jawaban cepat untuk "pernah belum?".** Status terbaca sekali lirik lewat warna + ikon + teks.

---

## 3. Warna

Token CSS shadcn (oklch) di `src/index.css`, didaftarkan lewat `@theme inline`.

```css
:root {
  --background: oklch(0.975 0.004 270);      /* kertas, sedikit dingin */
  --card: oklch(1 0 0);
  --muted: oklch(0.955 0.006 270);
  --border: oklch(0.91 0.008 270);

  --primary: oklch(0.47 0.17 272);           /* biru tinta */
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.47 0.17 272);
  --tint: oklch(0.95 0.035 272);             /* panel biru sangat muda */
  --tint-foreground: oklch(0.35 0.14 272);
  --ink: oklch(0.22 0.03 272);               /* panel gelap untuk elemen hero */
  --ink-foreground: oklch(0.97 0.01 272);

  /* skala heatmap posting */
  --heat-0: oklch(0.94 0.01 270);
  --heat-1: oklch(0.85 0.07 272);
  --heat-2: oklch(0.70 0.13 272);
  --heat-3: oklch(0.52 0.17 272);
  --heat-4: oklch(0.38 0.15 272);

  /* status — selalu dipasangkan dengan teks/ikon */
  /* L disesuaikan dari usulan awal (0.55/0.58/0.56/0.56) supaya teks status
     di atas *-soft lolos AA 4.5:1 (terukur 4.57/4.83/4.67/4.62). */
  --status-baru: oklch(0.51 0.14 160);
  --status-baru-soft: oklch(0.95 0.045 160);
  --status-pernah: oklch(0.53 0.13 65);
  --status-pernah-soft: oklch(0.96 0.05 85);
  --status-invalid: oklch(0.55 0.20 27);
  --status-invalid-soft: oklch(0.96 0.03 27);
  --status-siap: oklch(0.52 0.12 235);
  --status-siap-soft: oklch(0.95 0.035 235);

  --radius: 0.875rem;
}

.dark {
  --background: oklch(0.155 0.012 272);
  --card: oklch(0.2 0.014 272);
  --muted: oklch(0.24 0.014 272);
  --border: oklch(0.3 0.016 272);

  --primary: oklch(0.72 0.14 272);
  --primary-foreground: oklch(0.16 0.03 272);
  --ring: oklch(0.72 0.14 272);
  --tint: oklch(0.27 0.06 272);
  --tint-foreground: oklch(0.88 0.06 272);
  --ink: oklch(0.32 0.09 272);
  --ink-foreground: oklch(0.97 0.01 272);

  --heat-0: oklch(0.24 0.014 272);
  --heat-1: oklch(0.35 0.07 272);
  --heat-2: oklch(0.48 0.12 272);
  --heat-3: oklch(0.62 0.15 272);
  --heat-4: oklch(0.78 0.13 272);

  --status-baru: oklch(0.74 0.14 160);
  --status-baru-soft: oklch(0.28 0.05 160);
  --status-pernah: oklch(0.80 0.13 80);
  --status-pernah-soft: oklch(0.30 0.05 80);
  --status-invalid: oklch(0.72 0.17 27);
  --status-invalid-soft: oklch(0.30 0.06 27);
  --status-siap: oklch(0.74 0.11 235);
  --status-siap-soft: oklch(0.28 0.04 235);
}
```

### Pemetaan status (jangan diubah)

| Konteks | Nilai | Warna | Ikon Lucide | Label UI |
|---|---|---|---|---|
| Cek link | `baru` | status-baru | `CircleCheck` | "Baru" |
| Cek link | `sudah_ada` | status-pernah | `History` | "Pernah · {tanggal}" |
| Cek link | `tidak_valid` | status-invalid | `CircleAlert` | "Link tidak valid" |
| Konten | `draft` | muted | `PencilLine` | "Draft" |
| Konten | `siap` | status-siap | `Clock` | "Siap posting" |
| Konten | `diposting` | status-baru | `Send` | "Diposting" |

### Aturan warna
- `primary` untuk aksi utama, link, navigasi aktif, fokus. Maksimal satu tombol `primary` per layar.
- `tint` untuk panel yang ingin ditonjolkan secara lembut (mis. kotak cek link). `ink` maksimal satu elemen per layar, untuk elemen hero.
- Jangan memakai oranye Shopee, oranye-cokelat atau krem Kocek. Platform (Shopee Video, TikTok, dst.) tampil sebagai chip netral, bukan warna mereknya.
- Kontras teks minimal WCAG AA di kedua mode.

---

## 4. Tipografi

Tiga peran font, semua via Fontsource (variable):

| Peran | Font | Dipakai untuk |
|---|---|---|
| Display | **Archivo** (`@fontsource-variable/archivo`) | Judul halaman, angka statistik besar, judul hero |
| Teks | **Geist** (`@fontsource-variable/geist`) | Semua teks isi, tombol, form |
| Mono | **Geist Mono** (`@fontsource-variable/geist-mono`) | Label laci, ID produk, tanggal di tabel, angka kecil |

Skala:

| Peran | Kelas |
|---|---|
| Judul halaman | `font-display text-2xl md:text-3xl font-semibold tracking-tight` |
| Angka statistik hero | `font-display text-4xl md:text-5xl font-semibold tabular-nums tracking-tight` |
| Judul seksi | `text-base font-semibold` |
| Label laci | `font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground` |
| Teks isi | `text-sm` |
| Meta | `text-xs text-muted-foreground` |
| ID produk | `font-mono text-xs` |

- Angka uang & statistik selalu `tabular-nums`.
- Judul produk `line-clamp-2`.

---

## 5. Permukaan, spasi, radius

Empat jenis permukaan; pilih sesuai peran, jangan semuanya kartu:

1. **Kanvas** (`bg-background`): latar halaman.
2. **Kartu** (`bg-card`, `rounded-2xl`, tanpa border di mode terang, `shadow-[0_1px_2px_oklch(0_0_0/0.04)]`; border tipis hanya di mode gelap): blok konten utama.
3. **Panel tint** (`bg-tint text-tint-foreground rounded-2xl`): elemen yang ingin ditonjolkan, mis. kotak cek link.
4. **Strip/daftar terbuka**: konten langsung di kanvas, dipisah garis `divide-y` atau jarak, tanpa kartu. Cocok untuk daftar dan statistik ringkas.

- Spasi kelipatan 4. Padding halaman `px-4 md:px-8`. Jarak antar seksi `gap-8 md:gap-10` (lebih lega dari v1). Isi kartu `p-4 md:p-5`.
- Radius: kartu & panel `rounded-2xl`, tombol & input `rounded-xl`, badge `rounded-full`, thumbnail `rounded-xl`.
- Lebar konten desktop `max-w-6xl`. **Judul halaman dan konten harus memakai container yang sama** sehingga tepi kirinya sejajar.

### Tab kartu indeks
Komponen `IndexTab`: tab kecil yang menempel di tepi atas kiri kartu (`-mt-px`, `rounded-t-lg`, `px-2.5 py-1`, latar sama dengan kartu atau status-soft), berisi teks mono kecil. Dipakai pada kartu produk (kode produk) dan hasil cek link (status). Jangan dipakai di semua kartu; hanya entitas arsip (produk, konten).

### Label laci
Komponen `DrawerLabel`: `01 · NAMA SEKSI` + garis tipis yang mengisi sisa lebar (`flex items-center gap-3` + `h-px flex-1 bg-border`). Opsional aksi kecil di kanan ("Lihat semua →"). Dipakai sebagai kepala setiap seksi menggantikan judul kartu biasa.

---

## 6. Layout & navigasi

### Mobile (< 768px)
- **Navigasi bawah** 4 item: Beranda, Cek link, Produk, Pengaturan. Item tengah "Cek link" ditonjolkan: tombol bulat `bg-primary` sedikit terangkat dari bar.
- Header: judul halaman `font-display`. Halaman detail punya tombol kembali.
- Aksi utama di zona jempol. Dialog & menu sebagai Drawer (bottom sheet).

### Desktop (≥ 768px)
- **Sidebar kiri** (lebar 248px, `bg-background`, tanpa border kanan tebal; cukup beda permukaan dengan konten). Isi: logo Laci, navigasi (Beranda, Cek link, Produk, Pengaturan; Cek link item biasa di bawah Beranda), profil di bawah.
- Navigasi aktif: latar `tint`, teks `tint-foreground`, ikon terisi warna primary.
- Area konten `bg-background`, berisi kartu putih.
- Dialog di tengah. Daftar produk boleh menjadi tabel padat.

Satu komponen `ResponsiveDialog` (Drawer/Dialog sesuai lebar layar).

### Logo
Logomark SVG buatan sendiri: bentuk laci geometris (persegi membulat dengan satu garis horizontal dan pegangan kecil), satu warna `primary`, garis tebal konsisten. Wordmark "Laci" memakai Archivo semibold. Logomark yang sama dipakai untuk favicon dan ikon PWA. Jangan memakai ikon Lucide sebagai logo.

---

## 7. Spesifikasi halaman Beranda

Urutan dari atas (mobile & desktop):

1. **Top bar** sama dengan halaman lain: judul "Beranda". Di bawahnya satu baris sapaan "Selamat siang, {nama depan}" (`font-medium`) + tanggal dalam mono kecil.
2. **Panel cek link (hero, panel `tint`)**: label laci `01 · CEK LINK`, kalimat "Tempel link Shopee, Laci kasih tahu kalau produknya pernah kamu buat." Input lebar penuh + tombol `primary` "Cek". Menempel banyak link membuka halaman Cek link dengan hasilnya. Ini elemen paling dominan di Beranda.
3. **Antrian posting** (`02 · ANTRIAN POSTING`): strip horizontal yang bisa digeser berisi thumbnail 9:16 konten berstatus `siap` (lebar ±128px mobile, ±160px desktop), dengan nama produk 1 baris dan nama akun di bawahnya. Kosong → kalimat singkat + tombol "Tambah konten".
4. **Ringkasan** (`03 · RINGKASAN`), permukaan strip (bukan 3 kartu terpisah): satu baris berisi 3 angka besar (`font-display`) dipisah garis vertikal: Produk · Diposting minggu ini · Diposting bulan ini. Di bawah angka, keterangan kecil dengan perbandingan ("+2 dari minggu lalu"). Di bawahnya **bar proporsi status konten**: satu bar horizontal tersegmentasi (draft/siap/diposting) dengan legenda angka. Ini menggantikan deretan badge + angka.
5. **Kalender posting** (`04 · KONSISTENSI`): heatmap gaya kalender 5–6 minggu terakhir (kotak kecil per hari, skala `--heat-0..4`), plus "Streak: 3 hari" dan "Hari paling aktif: Jumat". Data posting harian yang jarang lebih bermakna sebagai heatmap daripada grafik batang yang kebanyakan kosong. Sediakan tooltip per kotak dan tabel alternatif untuk aksesibilitas.
6. **Produk terbaru** (`05 · PRODUK TERBARU`): 3–5 kartu indeks produk.

Desktop: baris 2 (hero) lebar penuh; baris 4 dan 5 bisa berdampingan (`grid-cols-5`, ringkasan 3 kolom, kalender 2 kolom).

---

## 8. Komponen & pola lain

### Tombol
- Varian shadcn. Tinggi `h-11` di mobile. Label kata kerja ("Cek link", "Simpan produk", "Tambah dari Drive"). Saat proses: disabled + spinner + "Mengecek…".

### StatusBadge
- `bg-status-*-soft text-status-*`, `rounded-full px-2.5 py-0.5 text-xs font-medium`, ikon 14px di depan (lihat tabel status).

### Kartu produk (kartu indeks)
- `IndexTab` berisi kode produk mono. Isi: thumbnail konten terbaru 72px (atau kotak `muted` dengan ikon `Package`), nama 2 baris, harga `tabular-nums`, chip kategori, lalu baris meta "3 konten · terakhir diposting 12 Des". Kartu bisa diklik seluruhnya; hover: naik 1px + bayangan sedikit lebih dalam.

### Grid konten
- 9:16 untuk video, 1:1 untuk foto. 2 kolom mobile, 4–5 desktop. Thumbnail tanpa bingkai kartu; badge status di pojok kiri atas, ikon `Play` di tengah untuk video, gradien gelap tipis di bawah thumbnail untuk teks nama akun.

- Masonry (`columns-2 md:columns-4 lg:columns-5`, item `break-inside-avoid`) supaya foto 1:1 di samping video 9:16 tidak menyisakan lubang. Nama file tampil di thumbnail cadangan foto; video cadangan cukup ikon `Play`.

### Hasil cek link
- Ringkasan atas dalam strip: "12 link · 8 baru · 3 pernah · 1 tidak valid", setiap angka berwarna status.
- Setiap hasil berupa kartu indeks: `IndexTab` berisi status, isi nama produk/potongan link + kode mono, aksi kontekstual di kanan ("Simpan", "Lihat riwayat", "Kenapa?"). Hasil "pernah" menampilkan mini-strip thumbnail konten yang sudah ada.

- Panel input: `tint` + `01 · TEMPEL LINK` + kalimat display sebagai label. Dibuka dari Beranda (tempel banyak link) atau `?teks=` langsung menjalankan cek.
- Kartu "baru" di desktop: link + kode di kiri (2/5), form di kanan (3/5).

### Halaman lain
- **Produk:** `01 · LACI PRODUK` dengan jumlah di kanan (`drawerMetaClass`), baris cari + filter, grid kartu indeks 2 kolom desktop.
- **Detail produk:** judul top bar boleh dua baris (`line-clamp-2`), `01 · KARTU PRODUK` (kartu indeks: harga display, chip kategori, link, tanggal), `02 · KONTEN` (satu tombol primary "Upload video/foto" + outline "Tambah dari Drive", lalu grid konten), `03 · KELUARKAN DARI LACI` (tombol hapus).
- **Pengaturan:** profil di panel `tint`, lalu akun, template, tampilan, sesi; daftar di `surface-card` dengan `divide-y`, tombol "Tambah" di bawah daftar.
- Keterangan kecil di kanan DrawerLabel ("3 konten", "2 siap") memakai `drawerMetaClass`: mono 11px `muted-foreground`.

### Form
- Label di atas input, bantuan di bawah, error merah di bawah. Input harga prefix "Rp", format ribuan, `inputMode="numeric"`. Validasi zod yang sama dengan backend.

### Kosong, memuat, error
- **Kosong:** ikon Lucide 40px di dalam kotak `tint` membulat + judul pendek + satu kalimat + satu tombol. Tanpa ilustrasi/maskot.
- **Memuat:** skeleton yang bentuknya sama dengan konten aslinya.
- **Error:** pesan manusiawi + langkah perbaikan + "Coba lagi".

### Umpan balik
- Toast Sonner: atas-tengah di mobile, bawah-kanan di desktop.
- Hapus: dialog konfirmasi `destructive`, sebutkan bahwa file di Google Drive tidak ikut terhapus.

### Panel tint + lembar yang ditarik keluar
Untuk halaman di luar app yang memperkenalkan Laci dalam satu layar (masuk, nanti onboarding). Contoh: `src/pages/masuk.tsx`.
- Desktop: dua kolom (`6fr / 5fr`), tinggi pas satu layar (`h-dvh`, tanpa scroll halaman). Kiri = panel `bg-tint text-tint-foreground`, `rounded-r-3xl`, isi di tengah vertikal: logo di pojok kiri atas, label mono `Laci · …` (`muted-foreground`), kalimat display maksimal 2 baris (`text-4xl xl:text-5xl`), lalu poin bernomor bergaya `DrawerLabel` (`01 · JUDUL` + garis `border`). Poin bukan `h2`. Tanpa dekorasi lain.
- Kanan: `bg-background`, isi di tengah vertikal, lebar maksimal 380px, diawali `DrawerLabel`.
- Mobile: panel tint jadi header pendek (logo, label, judul `text-3xl`). Isi halaman berada di lembar `bg-card rounded-t-3xl -mt-6` yang menimpa header, masuk dengan `animate-tarik`. Aksi utama wajib terlihat tanpa scroll di 390×740; poin keunggulan pindah ke bawah aksi sebagai daftar ringkas bernomor.
- Jangan pakai `ink` untuk panel sebesar ini: terlalu gelap dan tidak senada dengan app (umpan balik pengguna).

### Grafik
- Saat ini tidak ada Recharts (dependensi dihapus); Beranda memakai angka, bar proporsi, dan heatmap CSS. Kalau grafik dibutuhkan lagi: Recharts tanpa garis grid vertikal, grid horizontal putus-putus tipis, sumbu tanpa garis, label `text-xs` mono, tooltip berbentuk kartu kecil. Warna hanya dari token (`primary`, `heat-*`, status). Jangan menampilkan grafik yang >70% datanya nol; pilih bentuk lain (heatmap, angka, daftar).

---

## 9. Gerak

- Fade/slide 150–200ms untuk dialog, drawer, toast.
- Kartu yang bisa diklik: transisi `translate-y` + bayangan 150ms.
- Saat hasil cek link muncul: tiap baris masuk bertahap (stagger 30ms, maksimal 10 baris).
- Lembar mobile halaman masuk: `animate-tarik` (naik 24px, 200ms).
- Seksi landing: isi tiap pita muncul saat masuk layar (`[data-pita]`, fade + naik 24px, jeda bertahap maksimal 3 langkah).
- Hormati `prefers-reduced-motion`.

---

## 10. Bahasa (microcopy)

- Bahasa Indonesia santai-sopan, sapaan **"kamu"**. Kalimat pendek.
- Huruf kapital hanya di awal kalimat (kecuali label laci yang memang kapital mono).
- Istilah baku: **produk**, **konten**, **akun**, **link**, **caption**, **diposting**.
- Uang `Rp45.000`. Tanggal `12 Des 2026`, relatif untuk yang dekat. Zona Asia/Jakarta.

---

## 11. Aksesibilitas

- Semua elemen interaktif bisa dijangkau keyboard dengan fokus terlihat.
- Tombol ikon wajib `aria-label`. Status tidak pernah hanya lewat warna.
- Heatmap & grafik punya tabel alternatif. Thumbnail punya `alt`.

---

## 12. Dilarang

- Pola "template admin": deretan kartu statistik setara ber-border di bagian paling atas halaman.
- Semua seksi memakai kartu ber-border yang sama.
- Grafik batang yang hampir kosong.
- Gradien dekoratif, glassmorphism, bayangan tebal, maskot/ilustrasi, emoji di UI. Satu pengecualian: latar hero landing (`latar-arsip` di `index.css`) boleh berisi blob lembut dari token tema (`primary`, `heat-2`, `heat-3`), diredam di belakang teks supaya kontras tetap AA. Jangan dipakai di halaman aplikasi.
- Font Bricolage Grotesque (terlalu umum di proyek buatan AI), Plus Jakarta Sans, warna oranye/krem (milik Kocek), warna merek platform.
- Lebih dari satu tombol `primary` per layar. Teks di bawah 11px.
- Warna/ukuran hardcode di komponen; selalu pakai token dan skala Tailwind.
- Menulis ulang komponen yang sudah ada di shadcn.

---

## 13. Cara Claude Code memakai dokumen ini

1. Terapkan token, font, `DrawerLabel`, `IndexTab`, `StatusBadge`, `ResponsiveDialog`, logo, dan shell layout lebih dulu, lalu perbarui halaman `/dev/ui` untuk menampilkan semuanya di mode terang & gelap.
2. Setelah mengubah sebuah halaman, jalankan dev server dan ambil screenshot di lebar **390px** dan **1440px** (Playwright atau browser yang tersedia). Lihat screenshot itu sendiri dan nilai dengan checklist di bawah. Perbaiki lalu ulangi sampai semua lolos.
3. Pola baru yang belum diatur: ikuti pola terdekat, lalu tambahkan aturannya ke dokumen ini.

### Checklist review visual
- [ ] Lolos kalimat uji di bagian 1 (terasa Laci, bukan template admin).
- [ ] Ada satu elemen dominan yang jelas di layar.
- [ ] Minimal dua jenis permukaan berbeda dipakai (bagian 5).
- [ ] Setiap seksi diawali `DrawerLabel`.
- [ ] Thumbnail konten nyata tampil bila datanya ada.
- [ ] Judul dan konten sejajar di tepi kiri; tidak ada ruang kosong janggal.
- [ ] Tidak ada grafik yang mayoritas kosong.
- [ ] Mode gelap sama rapinya dengan mode terang.
- [ ] Di 390px tidak ada teks terpotong, overflow horizontal (selain strip yang memang digeser), atau target sentuh < 44px.
