import type { ReactNode } from "react";
import { Link } from "react-router";
import { DrawerLabel } from "@/components/drawer-label";
import { Logo } from "@/components/logo";
import { Footer } from "@/pages/landing/landing-isi";
import { WADAH } from "@/pages/landing/landing-shared";

const DIPERBARUI = "17 Des 2026";
const tautan = "rounded font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";

/** Kerangka halaman hukum: header ke landing, judul, seksi berlabel laci, footer landing. */
function HalamanLegal({ judul, title, children }: { judul: string; title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <title>{title}</title>
      <header className={`${WADAH} flex h-16 items-center pt-safe`}>
        <Link to="/" aria-label="Laci, ke halaman awal" className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring">
          <Logo />
        </Link>
      </header>
      <main className={`${WADAH} flex flex-col gap-10 pt-8 pb-20 md:pt-14`}>
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight md:text-5xl">{judul}</h1>
          <p className="font-mono text-xs text-muted-foreground">Diperbarui {DIPERBARUI}</p>
        </div>
        <div className="flex max-w-3xl flex-col gap-12 text-sm leading-relaxed md:text-base [&_li]:pl-1 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Seksi({ nomor, judul, children }: { nomor: number; judul: string; children: ReactNode }) {
  const id = `seksi-${nomor}`;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <DrawerLabel nomor={nomor} id={id}>
        {judul}
      </DrawerLabel>
      {children}
    </section>
  );
}

const KONTAK = (
  <a href="mailto:dimasbp1726@gmail.com" className={tautan}>
    dimasbp1726@gmail.com
  </a>
);

export function PrivasiPage() {
  return (
    <HalamanLegal judul="Kebijakan privasi" title="Kebijakan privasi · Laci">
      <Seksi nomor={1} judul="Ringkasan">
        <p>
          Laci membantu kamu mencatat produk affiliate Shopee dan konten yang sudah kamu buat. Video dan foto kamu tetap di Google Drive
          kamu sendiri. Laci hanya menyimpan catatan tentang file itu, dan hanya bisa membuka file yang kamu upload lewat Laci atau kamu
          pilih sendiri.
        </p>
      </Seksi>

      <Seksi nomor={2} judul="Data yang disimpan">
        <ul>
          <li>Profil Google: nama, alamat email, dan foto profil, untuk menampilkan akunmu dan membedakan datamu dari pengguna lain.</li>
          <li>Token akses Google, disimpan terenkripsi, supaya Laci bisa mengupload dan membuka file Drive atas nama kamu.</li>
          <li>Data yang kamu isi: produk (nama, link, harga, kategori, catatan), akun media sosial, template caption, caption, dan hashtag.</li>
          <li>Catatan konten: ID file di Google Drive, nama file, jenis file, status, akun, platform, dan tanggal posting.</li>
          <li>Sesi login: hanya hash dari token sesi dan waktu kedaluwarsanya (30 hari).</li>
        </ul>
      </Seksi>

      <Seksi nomor={3} judul="Yang tidak disimpan">
        <ul>
          <li>Isi video dan foto. Upload berjalan langsung dari browser kamu ke Google Drive, tidak lewat server Laci.</li>
          <li>
            Thumbnail. Saat ditampilkan, thumbnail diambil dari Google Drive lewat server Laci dan langsung diteruskan ke browser kamu
            tanpa disimpan. Browser kamu boleh menyimpannya sementara selama 5 menit.
          </li>
          <li>Isi Drive lain yang tidak kamu pilih. Izin yang diminta tidak memungkinkan Laci melihatnya.</li>
        </ul>
      </Seksi>

      <Seksi nomor={4} judul="Penggunaan Google API">
        <p>Saat masuk, Laci meminta izin berikut:</p>
        <ul>
          <li>
            <code className="font-mono text-xs">openid</code>, <code className="font-mono text-xs">email</code>,{" "}
            <code className="font-mono text-xs">profile</code>: untuk login dan menampilkan nama serta foto profilmu.
          </li>
          <li>
            <code className="font-mono text-xs">drive.file</code>: untuk membuat folder Laci, mengupload konten, dan membuka file yang
            kamu upload lewat Laci atau kamu pilih lewat pemilih file Google. Izin ini tidak memberi akses ke file Drive lainnya.
          </li>
        </ul>
        <p>
          Data dari Google API hanya dipakai untuk menjalankan fitur Laci yang kamu gunakan. Data itu tidak dijual, tidak dipakai untuk
          iklan, dan tidak dibaca orang kecuali dengan persetujuanmu, untuk keamanan, atau karena diwajibkan hukum.
        </p>
        <p>
          Penggunaan dan pemindahan informasi yang diterima Laci dari Google API ke aplikasi lain mematuhi{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer" className={tautan}>
            Google API Services User Data Policy
          </a>
          , termasuk ketentuan Limited Use.
        </p>
        <p lang="en" className="text-muted-foreground">
          Laci's use and transfer to any other app of information received from Google APIs will adhere to Google API Services User Data
          Policy, including the Limited Use requirements.
        </p>
      </Seksi>

      <Seksi nomor={5} judul="Pihak lain dan cookie">
        <ul>
          <li>Cloudflare menjalankan server dan database Laci.</li>
          <li>Google menangani login dan penyimpanan file di Google Drive kamu.</li>
          <li>
            Laci memakai satu cookie, <code className="font-mono text-xs">laci_sid</code>, untuk menjaga kamu tetap masuk. Pilihan tema
            disimpan di browser kamu. Tidak ada cookie analitik atau iklan.
          </li>
        </ul>
      </Seksi>

      <Seksi nomor={6} judul="Menghapus data">
        <ul>
          <li>
            Menghapus konten di Laci hanya menghapus catatannya. File di Google Drive baru ikut dipindah ke sampah Drive kalau kamu
            mencentang pilihan itu di dialog hapus, dan masih bisa dipulihkan dari sampah Drive selama 30 hari.
          </li>
          <li>
            Hapus akun dari halaman Pengaturan di aplikasi. Semua data kamu di Laci langsung dihapus dan izin Google dicabut. File di Google
            Drive tidak ikut terhapus.
          </li>
          <li>
            Kamu juga bisa mencabut akses Laci kapan saja di{" "}
            <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer" className={tautan}>
              pengaturan akun Google
            </a>
            . Setelah dicabut, Laci tidak bisa lagi membuka file Drive kamu.
          </li>
        </ul>
      </Seksi>

      <Seksi nomor={7} judul="Kontak">
        <p>Pertanyaan tentang privasi bisa dikirim ke {KONTAK}.</p>
      </Seksi>
    </HalamanLegal>
  );
}

export function KetentuanPage() {
  return (
    <HalamanLegal judul="Ketentuan layanan" title="Ketentuan layanan · Laci">
      <Seksi nomor={1} judul="Layanan">
        <p>
          Laci adalah aplikasi web untuk mencatat produk affiliate Shopee, menghubungkan konten dari Google Drive, dan menandai konten yang
          sudah diposting. Laci tidak memposting apa pun ke Shopee Video atau platform lain. Selama masa beta, Laci gratis.
        </p>
      </Seksi>

      <Seksi nomor={2} judul="Akun">
        <p>Kamu masuk dengan akun Google dan bertanggung jawab atas semua aktivitas di akun Laci kamu.</p>
      </Seksi>

      <Seksi nomor={3} judul="Konten kamu">
        <p>
          Video, foto, caption, dan data produk tetap milik kamu. Kamu bertanggung jawab memastikan kontenmu boleh dipakai dan sesuai
          aturan program affiliate serta platform tempat kamu memposting.
        </p>
      </Seksi>

      <Seksi nomor={4} judul="Penggunaan yang wajar">
        <ul>
          <li>Jangan mencoba membuka data pengguna lain atau mengganggu kerja server Laci.</li>
          <li>Jangan memakai Laci untuk menyimpan catatan konten yang melanggar hukum.</li>
          <li>Akun yang menyalahgunakan layanan bisa dibatasi atau dihentikan.</li>
        </ul>
      </Seksi>

      <Seksi nomor={5} judul="Bukan bagian dari Shopee">
        <p>Laci tidak berafiliasi dengan, didukung, atau disponsori oleh Shopee. Nama Shopee hanya dipakai untuk menjelaskan link yang didukung.</p>
      </Seksi>

      <Seksi nomor={6} judul="Masa beta">
        <p>
          Selama beta, fitur bisa berubah dan layanan bisa terhenti sewaktu-waktu. Laci disediakan apa adanya, tanpa jaminan ketersediaan.
          File kontenmu tetap aman di Google Drive kamu walaupun Laci tidak bisa diakses.
        </p>
      </Seksi>

      <Seksi nomor={7} judul="Berhenti memakai Laci">
        <p>
          Kamu bisa menghapus akun kapan saja dari halaman Pengaturan. Cara data dihapus dijelaskan di{" "}
          <Link to="/privasi" className={tautan}>
            kebijakan privasi
          </Link>
          .
        </p>
      </Seksi>

      <Seksi nomor={8} judul="Perubahan dan kontak">
        <p>
          Kalau ketentuan ini berubah, tanggal di atas ikut diperbarui. Pertanyaan bisa dikirim ke {KONTAK}.
        </p>
      </Seksi>
    </HalamanLegal>
  );
}
