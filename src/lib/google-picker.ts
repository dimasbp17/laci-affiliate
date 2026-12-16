import type { GoogleAccessToken } from "@shared/api-types";
import { api, ApiError } from "./api";

export interface FileDrive {
  gdriveFileId: string;
  namaFile: string;
  mimeType: string;
}

/* Tipe minimal Google Picker yang dipakai (tanpa dependency @types). */
type PickerDoc = { id: string; name: string; mimeType: string };
interface DocsView {
  setIncludeFolders(include: boolean): DocsView;
}
interface PickerBuilder {
  addView(view: DocsView): PickerBuilder;
  enableFeature(feature: string): PickerBuilder;
  setOAuthToken(token: string): PickerBuilder;
  setDeveloperKey(key: string): PickerBuilder;
  setAppId(appId: string): PickerBuilder;
  setLocale(locale: string): PickerBuilder;
  setTitle(title: string): PickerBuilder;
  setCallback(cb: (data: { action: string; docs?: PickerDoc[] }) => void): PickerBuilder;
  build(): { setVisible(visible: boolean): void };
}
interface PickerApi {
  PickerBuilder: new () => PickerBuilder;
  DocsView: new (viewId: string) => DocsView;
  ViewId: { DOCS_IMAGES_AND_VIDEOS: string };
  Feature: { MULTISELECT_ENABLED: string };
  Action: { PICKED: string; CANCEL: string };
}
declare global {
  interface Window {
    gapi?: { load(name: string, opts: { callback: () => void; onerror: () => void }): void };
    google?: { picker: PickerApi };
  }
}

let loader: Promise<PickerApi> | null = null;

/** Muat skrip Google Picker sekali saja. */
function loadPicker(): Promise<PickerApi> {
  loader ??= new Promise<PickerApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://apis.google.com/js/api.js";
    script.async = true;
    script.onload = () => window.gapi!.load("picker", { callback: () => resolve(window.google!.picker), onerror: reject });
    script.onerror = reject;
    document.head.append(script);
  }).catch(() => {
    loader = null;
    throw new ApiError(0, "picker_load", "Google Drive tidak bisa dibuka. Periksa koneksi internet, lalu coba lagi.");
  });
  return loader;
}

/** Buka Google Picker: video & foto, bisa pilih banyak. null kalau dibatalkan. */
export async function pilihDariDrive(): Promise<FileDrive[] | null> {
  const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;
  const appId = import.meta.env.VITE_GOOGLE_APP_ID;
  if (!apiKey || !appId) {
    throw new ApiError(
      0,
      "picker_config",
      "Google Picker belum disiapkan. Isi VITE_GOOGLE_API_KEY dan VITE_GOOGLE_APP_ID di .dev.vars, lalu jalankan ulang pnpm dev.",
    );
  }
  const [{ accessToken }, picker] = await Promise.all([api<GoogleAccessToken>("/api/google/token"), loadPicker()]);

  return new Promise((resolve) => {
    new picker.PickerBuilder()
      .addView(new picker.DocsView(picker.ViewId.DOCS_IMAGES_AND_VIDEOS).setIncludeFolders(true))
      .enableFeature(picker.Feature.MULTISELECT_ENABLED)
      .setOAuthToken(accessToken)
      .setDeveloperKey(apiKey)
      .setAppId(appId)
      .setLocale("id")
      .setTitle("Pilih video atau foto")
      .setCallback((data) => {
        if (data.action === picker.Action.PICKED) {
          resolve((data.docs ?? []).map((d) => ({ gdriveFileId: d.id, namaFile: d.name, mimeType: d.mimeType })));
        } else if (data.action === picker.Action.CANCEL) {
          resolve(null);
        }
      })
      .build()
      .setVisible(true);
  });
}
