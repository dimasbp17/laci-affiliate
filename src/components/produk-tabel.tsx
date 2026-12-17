import { Package } from "lucide-react";
import { Link } from "react-router";
import type { ProdukItem } from "@shared/api-types";
import { formatTanggalRelatif } from "@shared/lib/date";
import { formatRupiah } from "@shared/lib/money";
import { KodeProduk } from "@/components/index-card";
import { KontenThumb } from "@/components/konten-thumb";

const th = "px-4 py-3 text-left text-xs font-medium text-muted-foreground";
const td = "px-4 py-3 align-middle";

/**
 * Daftar produk sebagai tabel padat (DESIGN §7: daftar produk boleh menjadi tabel padat).
 * Di HP kolom kategori, harga, dan riwayat disembunyikan; isinya pindah ke bawah nama.
 * Satu baris = satu tautan: link nama diregangkan menutupi seluruh baris.
 */
export function ProdukTabel({ list }: { list: ProdukItem[] }) {
  return (
    <div className="surface-card overflow-hidden">
      <table className="w-full table-fixed text-sm">
        <thead className="border-b">
          <tr>
            <th scope="col" className={th}>
              Produk
            </th>
            <th scope="col" className={`${th} hidden w-36 md:table-cell`}>
              Kategori
            </th>
            <th scope="col" className={`${th} hidden w-32 text-right md:table-cell`}>
              Harga
            </th>
            <th scope="col" className={`${th} w-28 text-right md:w-32`}>
              Konten
            </th>
            <th scope="col" className={`${th} hidden w-40 lg:table-cell`}>
              Terakhir diposting
            </th>
          </tr>
        </thead>
        <tbody>
          {list.map((p) => {
            const r = p.ringkasan;
            return (
              <tr key={p.id} className="relative border-b transition-colors last:border-b-0 hover:bg-muted/60 has-[a:focus-visible]:bg-muted/60">
                <td className={td}>
                  <div className="flex min-w-0 items-center gap-3">
                    {r.kontenTerbaruId ? (
                      <KontenThumb kontenId={r.kontenTerbaruId} alt="" fallbackIcon={Package} className="size-10 shrink-0 rounded-lg" />
                    ) : (
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <Package className="size-6" strokeWidth={1.5} aria-hidden="true" />
                      </span>
                    )}
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Link
                        to={`/produk/${p.id}`}
                        className="truncate font-medium outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline"
                      >
                        {p.nama}
                      </Link>
                      <KodeProduk shopId={p.shopId} itemId={p.itemId} className="truncate text-muted-foreground" />
                      <span className="truncate text-xs text-muted-foreground md:hidden">
                        {[p.harga !== null ? formatRupiah(p.harga) : null, p.kategori].filter(Boolean).join(" · ") || "Belum ada harga"}
                      </span>
                    </div>
                  </div>
                </td>
                <td className={`${td} hidden truncate text-muted-foreground md:table-cell`}>{p.kategori ?? "—"}</td>
                <td className={`${td} hidden text-right tabular-nums md:table-cell`}>{p.harga !== null ? formatRupiah(p.harga) : "—"}</td>
                <td className={`${td} text-right tabular-nums`}>
                  {r.jumlahKonten}
                  {r.belumDiposting > 0 && (
                    <span className="block text-xs text-muted-foreground">
                      {r.belumDiposting} belum<span className="sr-only"> diposting</span>
                    </span>
                  )}
                </td>
                <td className={`${td} hidden font-mono text-xs text-muted-foreground lg:table-cell`}>
                  {r.terakhirDiposting ? formatTanggalRelatif(r.terakhirDiposting) : "Belum"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
