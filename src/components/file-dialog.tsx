import { CircleAlert, ExternalLink, ImageIcon, Loader2, Unlink } from "lucide-react";
import { toast } from "sonner";
import type { KontenFile } from "@shared/api-types";
import { KontenThumb } from "@/components/konten-thumb";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useFileDrive, useLepasFile, useTambahFile } from "@/lib/konten";

/** Pratinjau satu file + lepas dari konten. File di Drive tidak pernah dihapus. */
export function FileDialog({ kontenId, file: f, onClose }: { kontenId: number; file: KontenFile; onClose: () => void }) {
  const lepas = useLepasFile(kontenId);
  const tambah = useTambahFile(kontenId);

  function lepaskan() {
    lepas.mutate(f.id, {
      onSuccess: () => {
        onClose();
        // Lepas tidak menyentuh Drive, jadi urungkan cukup mencatat ulang file yang sama.
        toast.success("File dilepas dari konten", {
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
    });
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
        <>
          <Button variant="ghost" className="text-destructive" disabled={lepas.isPending} onClick={lepaskan}>
            {lepas.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Unlink aria-hidden="true" />}
            Lepas dari konten
          </Button>
        </>
      }
    >
      <Pratinjau file={f} />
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
