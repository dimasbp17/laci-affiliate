/// <reference path="../worker-configuration.d.ts" />
/**
 * D1 palsu untuk tes route: SQLite bawaan Node in-memory dengan semua migrasi, dibungkus seperti binding D1
 * (cukup untuk metode yang dipakai Drizzle).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const DIR = join(import.meta.dirname, "../migrations");

type Param = string | number | bigint | null | Uint8Array;
const keParam = (p: unknown) => (typeof p === "boolean" ? Number(p) : p) as Param;

export function buatD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  for (const f of readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort()) {
    for (const stmt of readFileSync(join(DIR, f), "utf8").split("--> statement-breakpoint")) sqlite.exec(stmt);
  }
  const DB = {
    prepare: (sql: string) => ({
      bind: (...raw: unknown[]) => {
        const p = raw.map(keParam);
        return {
          all: async () => ({ results: sqlite.prepare(sql).all(...p), success: true, meta: {} }),
          raw: async () => {
            const s = sqlite.prepare(sql);
            s.setReturnArrays(true);
            return s.all(...p);
          },
          run: async () => (sqlite.prepare(sql).run(...p), { results: [], success: true, meta: {} }),
          first: async () => sqlite.prepare(sql).get(...p) ?? null,
        };
      },
    }),
    batch: async (stmts: { all: () => Promise<unknown> }[]) => {
      sqlite.exec("BEGIN");
      try {
        const hasil = [];
        for (const s of stmts) hasil.push(await s.all());
        sqlite.exec("COMMIT");
        return hasil;
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
  } as unknown as D1Database;
  return { sqlite, DB };
}
