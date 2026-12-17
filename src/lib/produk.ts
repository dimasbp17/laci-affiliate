import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { HasilCek, Produk, ProdukItem, RingkasanKonten } from "@shared/api-types";
import { formatTanggalRelatif } from "@shared/lib/date";
import { parseProdukQuery, type ProdukHalaman, type ProdukQuery } from "@shared/produk-filter";
import { formatNumber, parseRupiahInput } from "@shared/lib/money";
import { produkFieldsSchema, type ProdukCreateInput, type ProdukFieldsInput } from "@shared/schemas";
import { api } from "./api";

export const produkKeys = {
  all: ["produk"] as const,
  detail: (id: number) => ["produk", id] as const,
};

export function useProdukList(f: Partial<ProdukQuery> = {}) {
  const q = parseProdukQuery(f as Record<string, string | undefined>);
  const params = new URLSearchParams();
  if (q.cari) params.set("cari", q.cari);
  if (q.kategori) params.set("kategori", q.kategori);
  if (q.konten !== "semua") params.set("konten", q.konten);
  if (q.halaman > 1) params.set("halaman", String(q.halaman));
  return useQuery({
    queryKey: [...produkKeys.all, "list", q],
    queryFn: ({ signal }) => api<ProdukHalaman>(`/api/produk?${params}`, { signal }),
    // Daftar lama tetap tampil selama halaman/filter berikutnya dimuat, supaya layar tidak berkedip.
    placeholderData: keepPreviousData,
  });
}

/** Kategori yang pernah dipakai, untuk filter dan saran di input kategori. */
export function useKategori(): string[] {
  return (
    useQuery({
      queryKey: [...produkKeys.all, "kategori"],
      queryFn: ({ signal }) => api<{ kategori: string[] }>("/api/produk/kategori", { signal }),
      select: (d) => d.kategori,
    }).data ?? []
  );
}

export function useProduk(id: number) {
  return useQuery({
    queryKey: produkKeys.detail(id),
    queryFn: ({ signal }) => api<{ produk: ProdukItem }>(`/api/produk/${id}`, { signal }),
    select: (d) => d.produk,
  });
}

export function useCekLink() {
  return useMutation({
    mutationFn: (teks: string) => api<{ hasil: HasilCek[] }>("/api/produk/cek", { method: "POST", body: { teks } }),
  });
}

export function useSimpanProduk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (produk: ProdukCreateInput[]) =>
      api<{ produk: ProdukItem[] }>("/api/produk", { method: "POST", body: { produk } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: produkKeys.all }),
  });
}

export function useUbahProduk(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ProdukFieldsInput) => api<{ produk: ProdukItem }>(`/api/produk/${id}`, { method: "PUT", body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: produkKeys.all }),
  });
}

export function useHapusProduk(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ ok: true }>(`/api/produk/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.removeQueries({ queryKey: produkKeys.detail(id) });
      return qc.invalidateQueries({ queryKey: produkKeys.all });
    },
  });
}

/* ---------- Form produk (nilai input berupa teks) ---------- */

export type ProdukForm = { nama: string; harga: string; kategori: string; linkAffiliate: string; catatan: string };
export type ProdukFormErrors = Partial<Record<keyof ProdukForm, string>>;

export const FORM_KOSONG: ProdukForm = { nama: "", harga: "", kategori: "", linkAffiliate: "", catatan: "" };

export const formDariProduk = (p: Produk): ProdukForm => ({
  nama: p.nama,
  harga: p.harga === null ? "" : formatNumber(p.harga),
  kategori: p.kategori ?? "",
  linkAffiliate: p.linkAffiliate ?? "",
  catatan: p.catatan ?? "",
});

/** Validasi dengan skema yang sama dengan server. `input` siap dikirim kalau `errors` null. */
export function validasiProduk(form: ProdukForm): { input: ProdukFieldsInput; errors: ProdukFormErrors | null } {
  const input = { ...form, harga: parseRupiahInput(form.harga) };
  const result = produkFieldsSchema.safeParse(input);
  if (result.success) return { input, errors: null };
  const errors: ProdukFormErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof ProdukForm;
    errors[key] ??= issue.message;
  }
  return { input, errors };
}

/** "3 konten · terakhir 12 Des" / "Belum ada konten". */
export function ringkasanTeks(r: RingkasanKonten): string {
  if (r.jumlahKonten === 0) return "Belum ada konten";
  const terakhir = r.terakhirDiposting ? `terakhir diposting ${formatTanggalRelatif(r.terakhirDiposting)}` : "belum diposting";
  return `${r.jumlahKonten} konten · ${terakhir}`;
}
