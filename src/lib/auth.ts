import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AuthStatus, Me } from "@shared/api-types";
import { api, onUnauthorized } from "./api";
import { queryClient } from "./query-client";

export const authStatusKey = ["auth", "status"] as const;

export const authStatusQuery = {
  queryKey: authStatusKey,
  queryFn: ({ signal }: { signal: AbortSignal }) => api<AuthStatus>("/api/auth/status", { signal }),
  staleTime: 5 * 60_000,
};

export function useAuthStatus() {
  return useQuery(authStatusQuery);
}

/** Pengguna yang sedang login. Hanya dipakai di halaman setelah login (RequireAuth menjamin sudah login). */
export function useMe(): Me {
  return useAuthStatus().data!.user!;
}

/** Sesi habis di tengah jalan → anggap belum login; RequireAuth mengarahkan ke /masuk. */
onUnauthorized(() => queryClient.setQueryData<AuthStatus>(authStatusKey, { user: null }));

/** Hapus akun beserta semua datanya di Laci (file di Drive tetap), lalu kembali ke landing. */
export function useHapusAkun() {
  return useMutation({
    mutationFn: () => api<{ ok: true }>("/api/auth/akun", { method: "DELETE" }),
    // Muat ulang penuh: kalau cache login dikosongkan di SPA, RequireAuth/landing saling mengarahkan sampai /masuk.
    // Cookie sesi sudah dihapus server, jadi landing tampil sebagai pengunjung baru.
    onSuccess: () => window.location.replace("/"),
  });
}

/** Keluar lalu langsung ke Google; prompt=select_account membuat Google menampilkan daftar akun. */
export function useGantiAkun() {
  return useMutation({
    mutationFn: () => api<{ ok: true }>("/api/auth/logout", { method: "POST" }),
    // Navigasi penuh sekaligus membuang cache data akun lama. Gagal logout (mis. sesi sudah habis) tetap lanjut.
    onSettled: () => window.location.assign("/api/auth/google/login"),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ ok: true }>("/api/auth/logout", { method: "POST" }),
    onSettled: () => {
      // Buang semua data dari cache supaya tidak tersisa di perangkat.
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth" });
      qc.setQueryData<AuthStatus>(authStatusKey, { user: null });
    },
  });
}
