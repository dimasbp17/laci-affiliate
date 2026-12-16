# DESIGN.md — Kontrak Desain Laci

Dokumen ini adalah aturan desain yang WAJIB diikuti untuk semua UI di Laci. Bila ragu, pilih yang lebih sederhana dan lebih konsisten dengan dokumen ini. Basis teknis mengikuti Kocek (shadcn/ui, base color neutral, Tailwind 4, Plus Jakarta Sans); dokumen ini menimpa Kocek bila ada perbedaan. **Identitas visual Laci harus berbeda dari Kocek:** Kocek memakai aksen oranye-cokelat, latar krem, dan maskot ilustrasi kantong. Laci TIDAK memakai satu pun dari itu: aksen indigo, latar neutral, tanpa maskot/ilustrasi. Yang boleh diambil dari Kocek hanya struktur kode, komponen shadcn, dan font.

---

## 1. Prinsip

1. **HP dulu.** Mayoritas pengguna affiliate bekerja dari HP, sering sambil memegang produk. Desain untuk lebar 360–430px, baru diperluas ke desktop.
2. **Satu tujuan per layar.** Setiap halaman punya satu aksi utama yang jelas (mis. "Cek", "Simpan produk", "Tambah dari Drive").
3. **Jawaban cepat untuk pertanyaan "pernah belum?".** Status produk/konten harus terbaca dalam sekali lirik: lewat warna badge + teks, bukan warna saja.
4. **Konten adalah bintangnya.** Thumbnail video/foto mendapat ruang paling besar; chrome (border, bayangan, dekorasi) seminimal mungkin.
5. **Tenang, bukan ramai.** Permukaan netral, satu warna aksen, warna status hanya untuk status.

---

## 2. Warna

Gunakan token CSS shadcn (oklch) di `src/index.css`. Base netral dari shadcn tetap; hanya aksen dan token status yang ditambahkan/ditimpa. Aksen Laci adalah **biru tinta (indigo)**: tenang, rapi, terasa seperti alat kerja. Latar tetap neutral putih/abu (bukan krem).

```css
:root {
  --primary: oklch(0.47 0.17 272);          /* biru tinta / indigo */
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.47 0.17 272);
  --radius: 0.75rem;

  /* status — selalu dipasangkan dengan teks/ikon.
     L teks diturunkan dari usulan awal (0.58–0.62) supaya ≥ 4.5:1 di atas latar soft (WCAG AA). */
  --status-baru: oklch(0.50 0.15 160);       /* hijau */
  --status-baru-soft: oklch(0.96 0.04 160);
  --status-pernah: oklch(0.53 0.14 70);      /* amber — informasi riwayat */
  --status-pernah-soft: oklch(0.96 0.05 85);
  --status-invalid: oklch(0.55 0.21 27);     /* merah */
  --status-invalid-soft: oklch(0.96 0.03 27);
  --status-siap: oklch(0.52 0.13 235);       /* biru */
  --status-siap-soft: oklch(0.96 0.03 235);
}

.dark {
  --primary: oklch(0.70 0.14 272);          /* indigo terang untuk mode gelap */
  --primary-foreground: oklch(0.16 0.03 272);
  --ring: oklch(0.70 0.14 272);

  --status-baru: oklch(0.72 0.15 160);
  --status-baru-soft: oklch(0.28 0.05 160);
  --status-pernah: oklch(0.80 0.13 80);
  --status-pernah-soft: oklch(0.30 0.05 80);
  --status-invalid: oklch(0.70 0.18 27);
  --status-invalid-soft: oklch(0.30 0.06 27);
  --status-siap: oklch(0.72 0.12 235);
  --status-siap-soft: oklch(0.28 0.04 235);
}
```

Daftarkan ke Tailwind lewat `@theme inline` agar bisa dipakai sebagai `bg-status-baru-soft text-status-baru`, dst.

### Pemetaan status (jangan diubah)

| Konteks | Nilai | Warna | Label UI |
|---|---|---|---|
| Hasil cek link | `baru` | status-baru | "Baru" |
| Hasil cek link | `sudah_ada` | status-pernah | "Pernah · {tanggal}" |
| Hasil cek link | `tidak_valid` | status-invalid | "Link tidak valid" |
| Status konten | `draft` | netral (`bg-secondary text-secondary-foreground`) | "Draft" |
| Status konten | `siap` | status-siap | "Siap posting" |
| Status konten | `diposting` | status-baru | "Diposting" |

### Aturan warna
- `primary` HANYA untuk aksi utama, link, item navigasi aktif, dan fokus. Maksimal satu tombol `primary` per layar.
- Jangan memakai oranye Shopee atau oranye-cokelat/krem Kocek di mana pun selain badge status "pernah".
- Status "pernah" (amber) bersifat informasi riwayat, bukan peringatan.
- Platform (Shopee Video, TikTok, Instagram, Facebook) ditampilkan sebagai chip netral dengan ikon/nama, bukan warna merek masing-masing.
- Kontras teks minimal WCAG AA (4.5:1) di mode terang dan gelap.

---

## 3. Tipografi

- Font: **Plus Jakarta Sans** (variable) untuk semua teks. Angka uang & statistik pakai `tabular-nums`.
- Skala (mobile → desktop):

| Peran | Kelas |
|---|---|
| Judul halaman | `text-xl font-semibold` → `md:text-2xl` |
| Judul seksi / kartu | `text-base font-semibold` |
| Teks isi | `text-sm` (minimal 14px) |
| Keterangan / meta | `text-xs text-muted-foreground` |
| Angka statistik | `text-2xl font-semibold tabular-nums` |

- Maksimal 3 ukuran teks berbeda dalam satu kartu.
- Judul produk dipotong 2 baris (`line-clamp-2`), tidak pernah memecah layout.

---

## 4. Spasi, radius, bayangan

- Skala spasi Tailwind kelipatan 4. Padding halaman: `px-4` (mobile), `md:px-6`. Jarak antar seksi: `gap-6`. Isi kartu: `p-4`.
- Radius: kartu & dialog `rounded-xl`, tombol & input `rounded-lg`, badge & chip `rounded-full`, thumbnail `rounded-lg`.
- Bayangan: hampir tidak ada. Kartu memakai `border` tipis; bayangan hanya untuk elemen melayang (dropdown, toast, tombol aksi melayang).
- Lebar konten maksimum di desktop: `max-w-5xl mx-auto`; form: `max-w-xl`.

---

## 5. Layout & navigasi

### Mobile (< 768px)
- **Navigasi bawah** tetap, 4 item dengan ikon + label: **Beranda**, **Cek link**, **Produk**, **Lainnya** (huruf kapital hanya di awal, sesuai §9). Tinggi 64px + safe-area (`pb-[env(safe-area-inset-bottom)]`).
- Header atas sederhana: judul halaman di kiri, satu aksi ikon di kanan (opsional). Halaman detail punya tombol kembali.
- Aksi utama halaman berada di bawah, dalam jangkauan jempol (tombol lebar penuh menempel di atas navigasi bawah, atau tombol aksi melayang).
- Dialog dan menu aksi tampil sebagai **Drawer (bottom sheet)**.

### Desktop (≥ 768px)
- **Sidebar kiri** berisi item navigasi yang sama + profil di bawah. Navigasi bawah disembunyikan.
- **Top bar** yang sama dengan HP tetap tampil (menempel di atas, `border-b`, tinggi `h-14` di HP / `h-16` di desktop, sejajar dengan blok logo sidebar). Isinya diatur halaman lewat `PageHeader`, tidak ada isi lain.
- Dialog tampil sebagai `Dialog` di tengah.
- Daftar produk boleh menjadi tabel; di mobile tetap kartu.

Buat satu komponen `ResponsiveDialog` yang memilih Drawer/Dialog berdasarkan lebar layar, dan pakai itu di mana-mana.

---

## 6. Komponen & pola

### Tombol
- Varian: `default` (primary), `secondary`, `outline`, `ghost`, `destructive`. Ikuti shadcn.
- Tinggi minimum target sentuh 44px di mobile (`h-11`), `h-9`/`h-10` boleh di desktop.
- Label berupa kata kerja: "Cek link", "Simpan produk", "Tambah dari Drive", bukan "OK"/"Submit".
- Saat proses: tombol disabled + spinner kecil + label tetap ("Mengecek…").

### Badge status
- Komponen `StatusBadge` tunggal: `bg-status-*-soft text-status-*`, `rounded-full px-2.5 py-0.5 text-xs font-medium`, ikon kecil di depan (Lucide: `CircleCheck` baru, `History` pernah, `CircleAlert` invalid, `PencilLine` draft, `Clock` siap, `Send` diposting).
- Draft memakai `bg-secondary text-secondary-foreground`, bukan `text-muted-foreground` di atas `bg-muted` (kontrasnya hanya ±4.3:1).

### Kartu produk
- Baris: thumbnail konten terbaru (kotak 64px, atau ikon `Package` bila belum ada konten) · nama produk (2 baris) · harga · chip kategori · ringkasan "3 konten · terakhir 12 Des".
- Seluruh kartu dapat diklik menuju detail.

### Grid konten
- Rasio 9:16 untuk video, 1:1 untuk foto. 2 kolom di mobile, 3–4 di desktop.
- Di atas thumbnail: badge status di pojok kiri atas, ikon `Play` di tengah untuk video.
- Di bawah: nama akun + platform, tanggal posting.
- Klik kotak → dialog konten (`ResponsiveDialog`): pratinjau di atas (video lewat pemutar Drive, foto memakai thumbnail besar, link "Buka di Google Drive"), lalu status (toggle 3 pilihan), akun, platform, tanggal posting, caption, hashtag, tombol `outline` "Salin caption + hashtag". Primary: "Simpan konten".
- Memilih akun mengisi platform dari akun itu. Status "Diposting" dengan tanggal kosong otomatis diisi hari ini.
- Kalau file Drive tidak bisa dibuka, pesan error + langkah perbaikan menggantikan pratinjau; isian lain tetap bisa diubah.
- Di kanan judul bagian Konten (menumpuk di bawah judul di HP): "Upload video/foto" (primary, di HP membuka galeri/kamera) dan "Tambah dari Drive" (`outline`, untuk file yang sudah ada di Drive).
- Upload berjalan satu per satu dan tampil sebagai daftar di atas grid: nama file, persen, progress bar. Selesai → baris hilang, konten muncul di grid. Gagal → pesan + langkah perbaikan, tombol "Coba lagi" dan tombol buang. Menutup tab saat upload memunculkan konfirmasi browser.

### Akun posting
- Bagian "Akun posting" di halaman Lainnya: daftar baris (nama akun + platform) dengan tombol ikon ubah & hapus; tambah/ubah lewat `ResponsiveDialog`.

### Hasil cek link
- Satu baris per link: badge status · nama produk / potongan link · aksi kontekstual ("Simpan" untuk baru, "Lihat riwayat" untuk pernah, "Kenapa?" untuk tidak valid).
- Ringkasan di atas daftar: "12 link · 8 baru · 3 pernah · 1 tidak valid".
- Baris "baru" langsung berisi isian produk (nama, harga, kategori, link affiliate) + tombol `outline` "Simpan". Kalau ada ≥ 2 produk baru, muncul satu tombol `primary` "Simpan semua produk baru (n)" yang menempel di atas navigasi bawah; tombol "Cek link" turun jadi `outline` supaya tetap satu `primary`.
- "Kenapa?" memakai `<details>` bawaan: alasan tampil di bawah baris, tanpa dialog.

### Form
- Label di atas input, keterangan bantuan di bawah (`text-xs text-muted-foreground`), pesan error merah di bawah input. Jangan pakai placeholder sebagai pengganti label.
- Input harga: prefix "Rp", format ribuan saat diketik, `inputMode="numeric"`.
- Validasi pakai skema zod yang sama dengan backend.

### Keadaan kosong, memuat, error
- **Kosong:** ikon Lucide besar netral + satu kalimat + satu tombol aksi. Contoh: "Belum ada produk. Tempel link Shopee untuk mulai." [Cek link]
- **Memuat:** skeleton dengan bentuk yang sama dengan konten aslinya. Jangan pakai spinner layar penuh.
- **Error:** kartu dengan pesan manusiawi + tombol "Coba lagi". Error Google ("File tidak ditemukan di Drive", "Akses Google perlu disambungkan ulang") selalu menyertakan langkah perbaikan.

### Umpan balik
- Toast (Sonner) untuk hasil aksi singkat: "Produk disimpan", "Caption disalin". Posisi atas-tengah di mobile, bawah-kanan di desktop.
- Aksi hapus memakai dialog konfirmasi dengan tombol `destructive` dan kalimat yang menyebut apa yang dihapus. Tegaskan bahwa file di Google Drive tidak ikut terhapus.
- Hapus dari dalam dialog yang sudah terbuka (mis. dialog konten): konfirmasi muncul inline di dialog itu, bukan dialog bertumpuk.

---

## 7. Ikon & ilustrasi

- Hanya **Lucide React**, ukuran 16px dalam teks/badge, 20px di tombol & navigasi, 40–48px di keadaan kosong. `strokeWidth` default.
- Tidak memakai ilustrasi, emoji, atau gambar dekoratif di UI.
- Logo Laci: monogram sederhana (bentuk laci/kotak dengan pegangan) satu warna `primary`. Dipakai juga untuk ikon PWA.

---

## 8. Gerak

- Pakai tw-animate-css seperlunya: fade/slide 150–200ms untuk dialog, drawer, dan toast.
- Tidak ada animasi dekoratif atau yang berulang. Hormati `prefers-reduced-motion`.

---

## 9. Bahasa & penulisan (microcopy)

- Bahasa Indonesia santai-sopan, menyapa dengan **"kamu"**.
- Kalimat pendek, langsung ke inti. Huruf kapital hanya di awal kalimat (bukan Title Case): "Tambah dari Drive", bukan "Tambah Dari Drive".
- Istilah baku di seluruh aplikasi: **produk**, **konten**, **akun**, **link**, **caption**, **diposting**. Jangan bergantian dengan sinonim ("item", "post", "tautan").
- Uang: `Rp45.000` (titik ribuan, tanpa desimal). Tanggal: `12 Des 2026`; relatif untuk yang dekat ("hari ini", "kemarin", "3 hari lalu"). Zona waktu Asia/Jakarta.

---

## 10. Aksesibilitas

- Semua elemen interaktif bisa dijangkau keyboard dan punya fokus yang terlihat (`ring`).
- Tombol ikon wajib punya `aria-label`.
- Status tidak pernah hanya dibedakan lewat warna; selalu ada teks/ikon.
- Gambar thumbnail punya `alt` berisi nama file atau nama produk.

---

## 11. Dilarang

- Gradien, glassmorphism, bayangan tebal, border berwarna-warni.
- Lebih dari satu tombol `primary` dalam satu layar.
- Warna merek Shopee/TikTok/Instagram sebagai warna UI.
- Teks di bawah 12px.
- Membuat komponen baru bila komponen shadcn yang ada bisa dipakai; tambahkan komponen shadcn lewat CLI-nya, jangan menulis ulang.
- Nilai warna/ukuran hardcode di komponen (`#4f46e5`, `px-[13px]`); selalu pakai token & skala Tailwind.

---

## 12. Cara Claude Code memakai dokumen ini

1. Di Fase 1, terapkan token warna, font, `ResponsiveDialog`, `StatusBadge`, layout shell (navigasi bawah + sidebar), serta komponen keadaan kosong/memuat/error sebelum membuat halaman fitur.
2. Buat halaman `/dev/ui` (hanya saat development) yang menampilkan semua token dan komponen dasar dalam mode terang & gelap, sebagai acuan visual.
3. Setiap komponen baru harus mengikuti dokumen ini. Bila perlu pola yang belum diatur di sini, ikuti pola terdekat lalu tambahkan aturannya ke DESIGN.md dan sebutkan di ringkasan fase.
