import { useState } from "react";
import { CircleAlert, ExternalLink, ImageIcon, Loader2, Unlink } from "lucide-react";
import { toast } from "sonner";
import type { KontenFile } from "@shared/api-types";
import { KontenThumb } from "@/components/konten-thumb";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useFileDrive, useLepasFile, useTambahFile } from "@/lib/konten";

/** Pratinjau satu file + lepas dari konten (opsional: file dipindah ke sampah Drive). */
export function FileDialog({ kontenId, file: f, onClose }: { kontenId: number; file: KontenFile; onClose: () => void }) {
  const lepas = useLepasFile(kontenId);
  const tambah = useTambahFile(kontenId);
  // Lepas butuh konfirmasi: di sana pengguna memilih apakah file ikut dibuang ke sampah Drive.
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [sampah, setSampah] = useState(false);

  function lepaskan() {
    lepas.mutate(
      { fileId: f.id, sampah },
      {
        onSuccess: (h) => {
          onClose();
          if (h.sampah === "gagal")
            return toast.warning("File dilepas, tapi tidak bisa dipindahkan ke sampah Drive. Hapus sendiri dari Google Drive kalau perlu.");
          if (h.sampah === "dipindah") return toast.success("File dilepas dan dipindahkan ke sampah Drive");
          // Drive tidak disentuh, jadi urungkan cukup mencatat ulang file yang sama.
          toast.success(h.sampah === "dilewati" ? "File dilepas. Tetap di Drive karena dipakai konten lain." : "File dilepas dari konten", {
            action: {
              label: "Urungkan",
              onClick: () =>
                tambah.mutate(
                  { peran: f.peran, files: [{ gdriveFileId: f.gdriveFileId, namaFile: f.namaFile, mimeType: f.mimeType }] },
                  { onError: (err) => toast.error(errorMessage(err)) },
                ),
            },
          });
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  }

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      className="sm:max-w-md"
      title={
        <span className="block truncate pr-8" title={f.namaFile}>
          {f.namaFile}
        </span>
      }
      description={f.tipe === "video" ? "Video" : "Foto"}
      footer={
        konfirmasi ? (
          <>
            <Button variant="destructive" disabled={lepas.isPending} onClick={lepaskan}>
              {lepas.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Unlink aria-hidden="true" />}
              {sampah ? "Lepas & buang ke sampah" : "Lepas file"}
            </Button>
            <Button variant="outline" disabled={lepas.isPending} onClick={() => setKonfirmasi(false)}>
              Batal
            </Button>
          </>
        ) : (
          <Button
            variant="ghost"
            className="text-destructive"
            onClick={() => {
              setSampah(false);
              setKonfirmasi(true);
            }}
          >
            <Unlink aria-hidden="true" />
            Lepas dari konten
          </Button>
        )
      }
    >
      {konfirmasi ? (
        <div className="flex flex-col gap-4 py-1">
          <p className="text-sm">
            File ini dilepas dari konten.{" "}
            {sampah
              ? "File-nya juga dipindah ke sampah Google Drive dan masih bisa dipulihkan selama 30 hari."
              : "File-nya tetap ada di Google Drive kamu."}
          </p>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 has-checked:border-destructive/40 has-checked:bg-status-invalid-soft">
            <input
              type="checkbox"
              checked={sampah}
              onChange={(e) => setSampah(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-destructive"
            />
            <span className="flex flex-col gap-0.5 text-sm">
              <span className="font-medium">Pindahkan juga ke sampah Google Drive</span>
              <span className="text-xs text-muted-foreground">Dilewati kalau file ini juga dipakai konten lain.</span>
            </span>
          </label>
        </div>
      ) : (
        <Pratinjau file={f} />
      )}
    </ResponsiveDialog>
  );
}

/** Video diputar lewat pemutar Drive; foto memakai thumbnail besar. Error Drive tampil dengan langkah perbaikan. */
function Pratinjau({ file: f }: { file: KontenFile }) {
  const drive = useFileDrive(f.id);
  const video = f.tipe === "video";

  if (drive.isError) {
    return (
      <div role="alert" className="flex gap-3 rounded-lg bg-status-invalid-soft p-3 text-sm text-status-invalid">
        <CircleAlert className="size-5 shrink-0" aria-hidden="true" />
        <p>{errorMessage(drive.error)}</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <div className={cn("flex justify-center overflow-hidden rounded-xl", video ? "bg-neutral-900" : "bg-muted")}>
        {video ? (
          <iframe
            src={`https://drive.google.com/file/d/${encodeURIComponent(f.gdriveFileId)}/preview`}
            title={`Pratinjau ${f.namaFile}`}
            allow="autoplay; fullscreen"
            className="aspect-9/16 max-h-[55dvh] w-full max-w-72 border-0"
          />
        ) : (
          <KontenThumb fileId={f.id} alt={f.namaFile} large fallbackIcon={ImageIcon} className="max-h-[55dvh] min-h-48 w-full object-contain" />
        )}
      </div>
      {video && (
        <p className="text-xs text-muted-foreground">
          Video yang baru diupload perlu beberapa menit diproses Google Drive sebelum bisa diputar. Kalau belum bisa, tutup dan buka lagi nanti.
        </p>
      )}
      {drive.data && (
        <a
          href={drive.data.webViewLink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 self-start rounded text-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
        >
          Buka di Google Drive
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
