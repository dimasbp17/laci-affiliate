import { CircleAlert, CircleCheck, Loader2, RotateCw, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { tipeDariMime, type FilePeran } from "@shared/konten";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { api, errorMessage } from "@/lib/api";
import { uploadKeDrive } from "@/lib/drive-upload";
import { pilihDariDrive } from "@/lib/google-picker";
import { useTambahFile } from "@/lib/konten";

type Upload = {
  key: string;
  file: File;
  peran: FilePeran;
  progress: number;
  status: "antri" | "upload" | "selesai" | "gagal";
  error?: string;
};

/** Upload dari perangkat ke folder Drive konten (file mentah ke subfolder mentah/), satu per satu, lalu dicatat di konten. */
export function useUploadKonten(kontenId: number) {
  const tambah = useTambahFile(kontenId);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const ubah = (key: string, patch: Partial<Upload>) => setUploads((u) => u.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const berjalan = uploads.some((u) => u.status === "antri" || u.status === "upload");

  // Tutup/muat ulang tab saat upload → browser minta konfirmasi.
  useEffect(() => {
    if (!berjalan) return;
    const cegah = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", cegah);
    return () => window.removeEventListener("beforeunload", cegah);
  }, [berjalan]);

  async function jalankan(antrian: Upload[]) {
    // Satu antrian selalu satu peran (lihat mulai/ulangi), jadi cukup satu folder.
    const peran = antrian[0]!.peran;
    let folderId: string;
    try {
      ({ folderId } = await api<{ folderId: string }>(`/api/konten/${kontenId}/folder${peran === "mentah" ? "?peran=mentah" : ""}`, { method: "POST" }));
    } catch (err) {
      antrian.forEach((u) => ubah(u.key, { status: "gagal", error: errorMessage(err) }));
      return;
    }
    let berhasil = 0;
    for (const u of antrian) {
      ubah(u.key, { status: "upload", progress: 0, error: undefined });
      try {
        const file = await uploadKeDrive(u.file, folderId, (p) => ubah(u.key, { progress: Math.round(p * 100) }));
        await tambah.mutateAsync({ peran, files: [file] });
        ubah(u.key, { status: "selesai", progress: 100 });
        berhasil++;
      } catch (err) {
        ubah(u.key, { status: "gagal", error: errorMessage(err) });
      }
    }
    if (berhasil) toast.success(`${berhasil} file diupload ke Google Drive`);
    // Yang berhasil sudah tampil di grid; baris gagal tetap untuk dicoba lagi.
    setUploads((list) => list.filter((x) => x.status !== "selesai"));
  }

  function mulai(files: File[], peran: FilePeran) {
    const media = files.filter((f) => tipeDariMime(f.type));
    if (media.length < files.length) toast.error("File selain video dan foto dilewati");
    if (media.length === 0) return;
    const baru = media.map((file): Upload => ({ key: crypto.randomUUID(), file, peran, progress: 0, status: "antri" }));
    setUploads((u) => [...u, ...baru]);
    void jalankan(baru);
  }

  return {
    uploads,
    berjalan,
    mulai,
    ulangi: (u: Upload) => {
      ubah(u.key, { status: "antri", error: undefined });
      void jalankan([u]);
    },
    buang: (key: string) => setUploads((u) => u.filter((x) => x.key !== key)),
  };
}

/** Pilih video/foto yang sudah ada di Drive lewat Google Picker, lalu catat di konten. */
export function useTambahDariDrive(kontenId: number) {
  const tambah = useTambahFile(kontenId);
  const [membuka, setMembuka] = useState(false);
  async function buka(peran: FilePeran) {
    setMembuka(true);
    try {
      const files = await pilihDariDrive();
      if (!files) return;
      const media = files.filter((f) => tipeDariMime(f.mimeType));
      if (media.length < files.length) toast.error("File selain video dan foto dilewati");
      if (media.length === 0) return;
      const { ditambah } = await tambah.mutateAsync({ peran, files: media });
      toast.success(ditambah ? `${ditambah} file ditambahkan` : "Semua file itu sudah ada di konten ini");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setMembuka(false);
    }
  }
  return { membuka, buka };
}

/** Tombol + input file tersembunyi. Di HP membuka galeri/kamera. */
export function TombolUpload({
  onFiles,
  variant,
  className,
  children,
}: {
  onFiles: (files: File[]) => void;
  variant?: "default" | "outline";
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="video/*,image/*"
        multiple
        hidden
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      <Button variant={variant} className={className} onClick={() => ref.current?.click()}>
        {children}
      </Button>
    </>
  );
}

export function DaftarUpload({
  uploads,
  onUlangi,
  onBuang,
}: {
  uploads: Upload[];
  onUlangi: (u: Upload) => void;
  onBuang: (key: string) => void;
}) {
  if (uploads.length === 0) return null;
  return (
    <ul className="flex flex-col divide-y rounded-xl border" aria-label="Upload ke Google Drive">
      {uploads.map((u) => (
        <li key={u.key} className="flex flex-col gap-2 p-3">
          <div className="flex items-center gap-2">
            {u.status === "gagal" ? (
              <CircleAlert className="size-4 shrink-0 text-status-invalid" aria-hidden="true" />
            ) : u.status === "selesai" ? (
              <CircleCheck className="size-4 shrink-0 text-status-baru" aria-hidden="true" />
            ) : (
              <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1 truncate text-sm">{u.file.name}</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {u.status === "antri" ? "Menunggu" : u.status === "gagal" ? "Gagal" : `${u.progress}%`}
            </span>
          </div>
          {u.status === "gagal" ? (
            <div className="flex flex-col gap-2 md:flex-row md:items-center">
              <p className="flex-1 text-xs text-status-invalid">{u.error}</p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => onUlangi(u)}>
                  <RotateCw aria-hidden="true" />
                  Coba lagi
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Buang ${u.file.name} dari daftar`} onClick={() => onBuang(u.key)}>
                  <X aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : (
            <Progress value={u.progress} aria-label={`Progres upload ${u.file.name}`} />
          )}
        </li>
      ))}
    </ul>
  );
}
