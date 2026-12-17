-- Fase V2-1: model konten-sentris (SPEC.md §4, "Migrasi data v1 → v2").
-- Urutan: tabel konten v1 diganti nama, tabel v2 dibuat, data dipindah, tabel v1 dihapus.
-- Harga dan catatan produk v1 tidak punya tempat di model v2 dan tidak dibawa.
PRAGMA defer_foreign_keys = true;
--> statement-breakpoint
DROP INDEX `konten_produk_file_idx`;
--> statement-breakpoint
DROP INDEX `konten_user_status_idx`;
--> statement-breakpoint
ALTER TABLE `konten` RENAME TO `konten_v1`;
--> statement-breakpoint
CREATE TABLE `konten` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`judul` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`caption` text,
	`hashtag` text,
	`gdrive_folder_id` text,
	`folder_lama` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "konten_status_chk" CHECK("konten"."status" in ('draft', 'siap', 'diposting'))
);
--> statement-breakpoint
CREATE INDEX `konten_user_created_idx` ON `konten` (`user_id`,`created_at`);
--> statement-breakpoint
CREATE INDEX `konten_user_status_idx` ON `konten` (`user_id`,`status`);
--> statement-breakpoint
CREATE TABLE `konten_file` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`konten_id` integer NOT NULL,
	`gdrive_file_id` text NOT NULL,
	`nama_file` text NOT NULL,
	`mime_type` text NOT NULL,
	`tipe` text NOT NULL,
	`peran` text DEFAULT 'jadi' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`konten_id`) REFERENCES `konten`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "konten_file_tipe_chk" CHECK("konten_file"."tipe" in ('video', 'foto')),
	CONSTRAINT "konten_file_peran_chk" CHECK("konten_file"."peran" in ('jadi', 'mentah'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `konten_file_konten_file_idx` ON `konten_file` (`konten_id`,`gdrive_file_id`);
--> statement-breakpoint
CREATE INDEX `konten_file_user_idx` ON `konten_file` (`user_id`);
--> statement-breakpoint
CREATE TABLE `konten_tag` (
	`konten_id` integer NOT NULL,
	`user_id` integer NOT NULL,
	`nama` text NOT NULL,
	PRIMARY KEY(`konten_id`, `nama`),
	FOREIGN KEY (`konten_id`) REFERENCES `konten`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `konten_tag_user_nama_idx` ON `konten_tag` (`user_id`,`nama`);
--> statement-breakpoint
CREATE TABLE `link_produk` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`konten_id` integer NOT NULL,
	`shop_id` text NOT NULL,
	`item_id` text NOT NULL,
	`link` text NOT NULL,
	`link_asli` text NOT NULL,
	`nama` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`konten_id`) REFERENCES `konten`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `link_produk_konten_produk_idx` ON `link_produk` (`konten_id`,`shop_id`,`item_id`);
--> statement-breakpoint
CREATE INDEX `link_produk_user_item_idx` ON `link_produk` (`user_id`,`item_id`);
--> statement-breakpoint
CREATE TABLE `posting` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`konten_id` integer NOT NULL,
	`akun_id` integer,
	`platform` text,
	`tanggal_posting` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`konten_id`) REFERENCES `konten`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`akun_id`) REFERENCES `akun`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "posting_platform_chk" CHECK("posting"."platform" is null or "posting"."platform" in ('shopee_video', 'tiktok', 'instagram', 'facebook'))
);
--> statement-breakpoint
CREATE INDEX `posting_user_tanggal_idx` ON `posting` (`user_id`,`tanggal_posting`);
--> statement-breakpoint
CREATE INDEX `posting_konten_idx` ON `posting` (`konten_id`);
--> statement-breakpoint
-- Satu produk v1 → satu konten. ID dipertahankan supaya file/link/posting bisa langsung dipetakan.
-- Status: tertinggi dari konten v1-nya. Caption/hashtag: dari konten v1 terbaru yang mengisinya.
INSERT INTO `konten` (`id`, `user_id`, `judul`, `status`, `caption`, `hashtag`, `gdrive_folder_id`, `folder_lama`, `created_at`, `updated_at`)
SELECT
  p.`id`,
  p.`user_id`,
  p.`nama`,
  CASE
    WHEN EXISTS (SELECT 1 FROM `konten_v1` k WHERE k.`produk_id` = p.`id` AND k.`status` = 'diposting') THEN 'diposting'
    WHEN EXISTS (SELECT 1 FROM `konten_v1` k WHERE k.`produk_id` = p.`id` AND k.`status` = 'siap') THEN 'siap'
    ELSE 'draft'
  END,
  (SELECT k.`caption` FROM `konten_v1` k WHERE k.`produk_id` = p.`id` AND k.`caption` IS NOT NULL ORDER BY k.`updated_at` DESC, k.`id` DESC LIMIT 1),
  (SELECT k.`hashtag` FROM `konten_v1` k WHERE k.`produk_id` = p.`id` AND k.`hashtag` IS NOT NULL ORDER BY k.`updated_at` DESC, k.`id` DESC LIMIT 1),
  NULL,
  1,
  p.`created_at`,
  max(p.`updated_at`, coalesce((SELECT max(k.`updated_at`) FROM `konten_v1` k WHERE k.`produk_id` = p.`id`), 0))
FROM `produk` p;
--> statement-breakpoint
-- Setiap konten v1 (satu file) → file "jadi" di konten produknya.
INSERT INTO `konten_file` (`user_id`, `konten_id`, `gdrive_file_id`, `nama_file`, `mime_type`, `tipe`, `peran`, `created_at`)
SELECT `user_id`, `produk_id`, `gdrive_file_id`, `nama_file`, `mime_type`, `tipe`, 'jadi', `created_at` FROM `konten_v1`;
--> statement-breakpoint
-- Kategori produk → tag (aturan shared/tag.ts: huruf kecil, spasi ganda dirapikan, maks 30 karakter).
INSERT INTO `konten_tag` (`konten_id`, `user_id`, `nama`)
SELECT `id`, `user_id`, trim(substr(replace(replace(replace(lower(trim(`kategori`)), '  ', ' '), '  ', ' '), '  ', ' '), 1, 30)) FROM `produk`
WHERE `kategori` IS NOT NULL AND trim(`kategori`) != '';
--> statement-breakpoint
-- Link produk v1 → link produk konten. Link affiliate diutamakan sebagai link yang "ditempel".
INSERT INTO `link_produk` (`user_id`, `konten_id`, `shop_id`, `item_id`, `link`, `link_asli`, `nama`, `created_at`)
SELECT `user_id`, `id`, `shop_id`, `item_id`, coalesce(`link_affiliate`, `link_asli`), `link_asli`, `nama`, `created_at` FROM `produk`;
--> statement-breakpoint
-- Konten v1 berstatus diposting → catatan posting; platform+akun+tanggal yang sama digabung.
-- Platform kosong diambil dari akunnya; tanggal kosong (tidak seharusnya ada) memakai waktu terakhir diubah.
INSERT INTO `posting` (`user_id`, `konten_id`, `akun_id`, `platform`, `tanggal_posting`, `created_at`)
SELECT k.`user_id`, k.`produk_id`, k.`akun_id`, coalesce(k.`platform`, a.`platform`), coalesce(k.`tanggal_posting`, k.`updated_at`), min(k.`updated_at`)
FROM `konten_v1` k
LEFT JOIN `akun` a ON a.`id` = k.`akun_id`
WHERE k.`status` = 'diposting'
GROUP BY k.`user_id`, k.`produk_id`, k.`akun_id`, coalesce(k.`platform`, a.`platform`), coalesce(k.`tanggal_posting`, k.`updated_at`);
--> statement-breakpoint
-- Placeholder template v1 → v2. {harga} tidak punya padanan dan dihapus.
UPDATE `template_caption`
SET `isi` = replace(replace(replace(`isi`, '{nama_produk}', '{judul}'), '{link}', '{daftar_link}'), '{harga}', ''), `updated_at` = unixepoch()
WHERE `isi` LIKE '%{nama_produk}%' OR `isi` LIKE '%{link}%' OR `isi` LIKE '%{harga}%';
--> statement-breakpoint
DROP TABLE `konten_v1`;
--> statement-breakpoint
DROP TABLE `produk`;
