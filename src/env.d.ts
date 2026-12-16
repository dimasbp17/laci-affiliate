interface ImportMetaEnv {
  /** API key Google yang dibatasi ke Picker API (dari .dev.vars, lihat vite.config.ts). */
  readonly VITE_GOOGLE_API_KEY?: string;
  /** Project number Google Cloud, untuk Picker (setAppId) supaya file terpilih bisa dibaca dengan scope drive.file. */
  readonly VITE_GOOGLE_APP_ID?: string;
}
