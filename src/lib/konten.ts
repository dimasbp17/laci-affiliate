import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Akun, Konten } from "@shared/api-types";
import type { AkunInput, KontenUpdateInput } from "@shared/schemas";
import { api } from "./api";
import type { FileDrive } from "./google-picker";
import { produkKeys } from "./produk";

const kontenKey = (produkId: number) => ["produk", produkId, "konten"] as const;

export function useKontenProduk(produkId: number) {
  return useQuery({
    queryKey: kontenKey(produkId),
    queryFn: ({ signal }) => api<{ konten: Konten[] }>(`/api/produk/${produkId}/konten`, { signal }),
    select: (d) => d.konten,
  });
}

/** Semua perubahan konten memengaruhi ringkasan produk, jadi semua query produk disegarkan. */
function useInvalidateProduk() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: produkKeys.all });
}

export function useTambahKonten(produkId: number) {
  const invalidate = useInvalidateProduk();
  return useMutation({
    mutationFn: (files: FileDrive[]) =>
      api<{ ditambah: number }>(`/api/produk/${produkId}/konten`, { method: "POST", body: { files } }),
    onSuccess: invalidate,
  });
}

export function useUbahKonten() {
  const invalidate = useInvalidateProduk();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: KontenUpdateInput }) =>
      api<{ konten: Konten }>(`/api/konten/${id}`, { method: "PUT", body }),
    onSuccess: invalidate,
  });
}

export function useHapusKonten() {
  const invalidate = useInvalidateProduk();
  return useMutation({
    mutationFn: (id: number) => api<{ ok: true }>(`/api/konten/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

/** Cek file masih bisa dibuka di Drive; error-nya sudah berupa pesan ramah dari server. */
export function useKontenDrive(id: number) {
  return useQuery({
    queryKey: ["konten", id, "drive"],
    queryFn: ({ signal }) => api<{ webViewLink: string }>(`/api/konten/${id}/drive`, { signal }),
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
    onSuccess: () => qc.invalidateQueries({ queryKey: akunKey }),
  });
}

export function useHapusAkun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<{ ok: true }>(`/api/akun/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: akunKey });
      // Nama akun di konten & ringkasan produk ikut berubah.
      return qc.invalidateQueries({ queryKey: produkKeys.all });
    },
  });
}
