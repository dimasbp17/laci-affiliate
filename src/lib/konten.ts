import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  Akun,
  Dashboard,
  HasilCariLink,
  HasilHapusKonten,
  HasilLepasFile,
  HasilTempelLink,
  KontenDetail,
  KontenHalaman,
  TagDipakai,
  HasilUbahKonten,
  TemplateCaption,
} from "@shared/api-types";
import type { FilePeran } from "@shared/konten";
import { parseKontenQuery, type KontenQuery } from "@shared/konten-filter";
import type { AkunInput, KontenCreateInput, KontenUpdateInput, PostingInput, TemplateInput } from "@shared/schemas";
import { api } from "./api";
import type { FileDrive } from "./google-picker";

/** Semua data konten (daftar, detail, tag, dashboard) di bawah satu kunci: satu perubahan menyegarkan semuanya. */
export const kontenKeys = {
  all: ["konten"] as const,
  detail: (id: number) => ["konten", "detail", id] as const,
};

/** Query daftar konten → parameter URL API (yang default tidak ikut). */
export function paramsKonten(q: KontenQuery) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (v === "" || v === null || v === "semua" || (k === "halaman" && v === 1)) continue;
    p.set(k, String(v));
  }
  return p;
}

export function useKontenList(f: Partial<Record<keyof KontenQuery, string>> = {}) {
  const q = parseKontenQuery(f);
  return useQuery({
    queryKey: [...kontenKeys.all, "list", q],
    queryFn: ({ signal }) => api<KontenHalaman>(`/api/konten?${paramsKonten(q)}`, { signal }),
    // Daftar lama tetap tampil selama halaman/filter berikutnya dimuat, supaya layar tidak berkedip.
    placeholderData: keepPreviousData,
  });
}

export function useKonten(id: number) {
  return useQuery({
    queryKey: kontenKeys.detail(id),
    queryFn: ({ signal }) => api<{ konten: KontenDetail }>(`/api/konten/${id}`, { signal }),
    select: (d) => d.konten,
  });
}

/** Tag yang pernah dipakai, paling sering dulu. */
export function useTag(): TagDipakai[] {
  return (
    useQuery({
      queryKey: [...kontenKeys.all, "tag"],
      queryFn: ({ signal }) => api<{ tag: TagDipakai[] }>("/api/tag", { signal }),
      select: (d) => d.tag,
    }).data ?? []
  );
}

/** Mutasi yang mengubah konten: detail langsung diisi dari respons (kalau ada), sisanya disegarkan. */
function useMutasiKonten<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      const k = (r as { konten?: KontenDetail } | undefined)?.konten;
      if (k) qc.setQueryData(kontenKeys.detail(k.id), { konten: k });
      return qc.invalidateQueries({ queryKey: kontenKeys.all });
    },
  });
}

export const useBuatKonten = () =>
  useMutasiKonten((body: KontenCreateInput) => api<{ konten: KontenDetail }>("/api/konten", { method: "POST", body }));

/** Body PUT lengkap dari data detail + bagian yang diubah (PUT mengganti semua kolom yang bisa diubah). */
export const bodyDari = (k: KontenDetail, patch: Partial<KontenUpdateInput>): KontenUpdateInput => ({
  judul: k.judul,
  status: k.status,
  caption: k.caption,
  hashtag: k.hashtag,
  tag: k.tag,
  ...patch,
});

export const useUbahKonten = (id: number) =>
  useMutasiKonten((body: KontenUpdateInput) => api<HasilUbahKonten>(`/api/konten/${id}`, { method: "PUT", body }));

export function useHapusKonten(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sampah: boolean) => api<HasilHapusKonten>(`/api/konten/${id}${sampah ? "?sampah=1" : ""}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.removeQueries({ queryKey: kontenKeys.detail(id) });
      return qc.invalidateQueries({ queryKey: kontenKeys.all });
    },
  });
}

export const useTambahFile = (id: number) =>
  // Tanpa peran = "jadi" (bawaan API). Peran hanya dikirim saat mengurungkan lepas file lama.
  useMutasiKonten(({ peran, files }: { peran?: FilePeran; files: FileDrive[] }) =>
    api<{ ditambah: number }>(`/api/konten/${id}/file`, { method: "POST", body: { peran, files } }),
  );

export const useLepasFile = (id: number) =>
  useMutasiKonten(({ fileId, sampah }: { fileId: number; sampah: boolean }) =>
    api<HasilLepasFile>(`/api/konten/${id}/file/${fileId}${sampah ? "?sampah=1" : ""}`, { method: "DELETE" }),
  );

export const useTempelLink = (id: number) =>
  useMutasiKonten((teks: string) => api<HasilTempelLink>(`/api/konten/${id}/link`, { method: "POST", body: { teks } }));

export const useHapusLink = (id: number) =>
  useMutasiKonten((linkId: number) => api<{ ok: true }>(`/api/konten/${id}/link/${linkId}`, { method: "DELETE" }));

export const useCatatPosting = (id: number) =>
  useMutasiKonten((body: PostingInput) =>
    api<{ konten: KontenDetail; digabung: boolean; link: HasilTempelLink | null }>(`/api/konten/${id}/posting`, { method: "POST", body }),
  );

export const useUbahKomisi = (id: number) =>
  useMutasiKonten(({ postingId, komisi }: { postingId: number; komisi: number | null }) =>
    api<{ konten: KontenDetail }>(`/api/konten/${id}/posting/${postingId}`, { method: "PATCH", body: { komisi } }),
  );

export const useHapusPosting = (id: number) =>
  useMutasiKonten((postingId: number) => api<{ konten: KontenDetail }>(`/api/konten/${id}/posting/${postingId}`, { method: "DELETE" }));

export function useCariLink() {
  return useMutation({
    mutationFn: (teks: string) => api<{ hasil: HasilCariLink[] }>("/api/cari-link", { method: "POST", body: { teks } }),
  });
}

/** Cek file masih bisa dibuka di Drive; error-nya sudah berupa pesan ramah dari server. */
export function useFileDrive(fileId: number) {
  return useQuery({
    queryKey: ["konten-file", fileId, "drive"],
    queryFn: ({ signal }) => api<{ webViewLink: string }>(`/api/konten-file/${fileId}/drive`, { signal }),
    retry: false,
    staleTime: 60_000,
  });
}

/* ---------- Akun posting ---------- */

const akunKey = ["akun"] as const;

export function useAkunList() {
  return useQuery({
    queryKey: akunKey,
    queryFn: ({ signal }) => api<{ akun: Akun[] }>("/api/akun", { signal }),
    select: (d) => d.akun,
  });
}

export function useSimpanAkun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: AkunInput }) =>
      api<{ akun: Akun }>(id ? `/api/akun/${id}` : "/api/akun", { method: id ? "PUT" : "POST", body }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: akunKey });
      // Nama akun tampil di riwayat posting.
      return qc.invalidateQueries({ queryKey: kontenKeys.all });
    },
  });
}

export function useHapusAkun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<{ ok: true }>(`/api/akun/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: akunKey });
      return qc.invalidateQueries({ queryKey: kontenKeys.all });
    },
  });
}

/* ---------- Template caption ---------- */

const templateKey = ["template"] as const;

export function useTemplateList() {
  return useQuery({
    queryKey: templateKey,
    queryFn: ({ signal }) => api<{ template: TemplateCaption[] }>("/api/template", { signal }),
    select: (d) => d.template,
  });
}

export function useSimpanTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: TemplateInput }) =>
      api<{ template: TemplateCaption }>(id ? `/api/template/${id}` : "/api/template", { method: id ? "PUT" : "POST", body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: templateKey }),
  });
}

export function useHapusTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<{ ok: true }>(`/api/template/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: templateKey }),
  });
}

/* ---------- Dashboard ---------- */

export function useDashboard() {
  return useQuery({
    queryKey: [...kontenKeys.all, "dashboard"],
    queryFn: ({ signal }) => api<Dashboard>("/api/dashboard", { signal }),
  });
}
