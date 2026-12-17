import { ArrowLeftRight, CircleAlert, ExternalLink, Film, ImageIcon, Loader2, Unlink } from "lucide-react";
import { toast } from "sonner";
import type { KontenFile } from "@shared/api-types";
import { KontenThumb } from "@/components/konten-thumb";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { useFileDrive, useLepasFile, useTambahFile, useUbahPeranFile } from "@/lib/konten";

/** Pratinjau satu file + pindah peran (jadi ↔ mentah) + lepas dari konten. File di Drive tidak pernah dihapus. */
export function FileDialog({ kontenId, file: f, onClose }: { kontenId: number; file: KontenFile; onClose: () => void }) {
  const ubahPeran = useUbahPeranFile(kontenId);
  const lepas = useLepasFile(kontenId);
  const tambah = useTambahFile(kontenId);
  const peranLain = f.peran === "jadi" ? "mentah" : "jadi";
  const sibuk = ubahPeran.isPending || lepas.isPending;

  function pindah() {
    ubahPeran.mutate(
      { fileId: f.id, peran: peranLain },
      {
        onSuccess: () => {
          toast.success(peranLain === "jadi" ? "Dipindahkan ke file jadi" : "Dipindahkan ke bahan mentah");
          onClose();
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  }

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
      title={f.namaFile}
      description={f.peran === "jadi" ? "File jadi" : "Bahan mentah"}
      footer={
        <>
          <Button variant="outline" disabled={sibuk} onClick={pindah}>
            {ubahPeran.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ArrowLeftRight aria-hidden="true" />}
            {peranLain === "jadi" ? "Pindahkan ke file jadi" : "Pindahkan ke bahan mentah"}
          </Button>
          <Button variant="ghost" className="text-destructive" disabled={sibuk} onClick={lepaskan}>
            {lepas.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Unlink aria-hidden="true" />}
            Lepas dari konten
          </Button>
        </>
      }
    >
      <div className="max-h-[60dvh] overflow-y-auto py-1">
        <Pratinjau file={f} />
      </div>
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
    <div className="flex flex-col items-center gap-2">
      {video ? (
        <iframe
          src={`https://drive.google.com/file/d/${encodeURIComponent(f.gdriveFileId)}/preview`}
          title={`Pratinjau ${f.namaFile}`}
          allow="autoplay; fullscreen"
          className="aspect-9/16 max-h-[50dvh] w-full max-w-xs rounded-lg border-0 bg-muted"
        />
      ) : (
        <KontenThumb
          fileId={f.id}
          alt={f.namaFile}
          large
          fallbackIcon={video ? Film : ImageIcon}
          className="aspect-square max-h-[50dvh] w-full max-w-xs rounded-lg"
        />
      )}
      {drive.data && (
        <a
          href={drive.data.webViewLink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded text-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
        >
          Buka di Google Drive
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
