/** Kriptografi sesi & token Google, hanya Web Crypto API (ada di Workers & Node). */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const bin = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Token sesi acak 32 byte (base64url). */
export function randomToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Kunci AES-256-GCM dari secret TOKEN_ENC_KEY (32 byte, base64 biasa atau base64url). */
export async function importEncKey(secret: string): Promise<CryptoKey> {
  const raw = fromBase64Url(secret.trim().replace(/=+$/, ""));
  if (raw.length !== 32) throw new Error("TOKEN_ENC_KEY harus 32 byte (base64)");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

/** Format: "<iv base64url>.<ciphertext+tag base64url>". IV 12 byte acak per enkripsi. */
export async function encrypt(key: CryptoKey, plain: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(plain));
  return `${toBase64Url(iv)}.${toBase64Url(new Uint8Array(ct))}`;
}

/** Melempar kalau data dirusak atau kuncinya beda (tag GCM tidak cocok). */
export async function decrypt(key: CryptoKey, stored: string): Promise<string> {
  const [iv, ct] = stored.split(".");
  if (!iv || !ct) throw new Error("Format data terenkripsi tidak valid");
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64Url(iv) }, key, fromBase64Url(ct));
  return decoder.decode(plain);
}
