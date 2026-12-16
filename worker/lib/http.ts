import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { z } from "zod";

/** Error yang dikirim ke klien sebagai `{ error: { code, message } }`. */
export class HttpError extends Error {
  readonly status: ContentfulStatusCode;
  readonly code: string;
  constructor(status: ContentfulStatusCode, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Baca & validasi body JSON. Melempar 400 dengan pesan zod pertama. */
export async function parseJson<S extends z.ZodType>(c: Context, schema: S): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new HttpError(400, "invalid_json", "Data yang dikirim tidak valid");
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HttpError(400, "validation", result.error.issues[0]?.message ?? "Data tidak valid");
  }
  return result.data;
}

/** Id numerik dari parameter URL; tidak valid diperlakukan sama dengan tidak ditemukan. */
export function parseId(raw: string, notFound: () => HttpError): number {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id < 1) throw notFound();
  return id;
}
