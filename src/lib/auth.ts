import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AuthStatus, Me } from "@shared/api-types";
import { api, onUnauthorized } from "./api";
import { queryClient } from "./query-client";

export const authStatusKey = ["auth", "status"] as const;

export function useAuthStatus() {
  return useQuery({
    queryKey: authStatusKey,
    queryFn: ({ signal }) => api<AuthStatus>("/api/auth/status", { signal }),
    staleTime: 5 * 60_000,
  });
}

/** Pengguna yang sedang login. Hanya dipakai di halaman setelah login (RequireAuth menjamin sudah login). */
export function useMe(): Me {
  return useAuthStatus().data!.user!;
}

/** Sesi habis di tengah jalan → anggap belum login; RequireAuth mengarahkan ke /masuk. */
onUnauthorized(() => queryClient.setQueryData<AuthStatus>(authStatusKey, { user: null }));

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
