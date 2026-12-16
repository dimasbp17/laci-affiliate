CREATE TABLE `akun` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`nama_akun` text NOT NULL,
	`platform` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "akun_platform_chk" CHECK("akun"."platform" in ('shopee_video', 'tiktok', 'instagram', 'facebook'))
);
--> statement-breakpoint
CREATE INDEX `akun_user_idx` ON `akun` (`user_id`);--> statement-breakpoint
CREATE TABLE `konten` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`produk_id` integer NOT NULL,
	`akun_id` integer,
	`gdrive_file_id` text NOT NULL,
	`nama_file` text NOT NULL,
	`mime_type` text NOT NULL,
	`tipe` text NOT NULL,
	`caption` text,
	`hashtag` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`platform` text,
	`tanggal_posting` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`produk_id`) REFERENCES `produk`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`akun_id`) REFERENCES `akun`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "konten_tipe_chk" CHECK("konten"."tipe" in ('video', 'foto')),
	CONSTRAINT "konten_status_chk" CHECK("konten"."status" in ('draft', 'siap', 'diposting')),
	CONSTRAINT "konten_platform_chk" CHECK("konten"."platform" is null or "konten"."platform" in ('shopee_video', 'tiktok', 'instagram', 'facebook'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `konten_produk_file_idx` ON `konten` (`produk_id`,`gdrive_file_id`);--> statement-breakpoint
CREATE INDEX `konten_user_status_idx` ON `konten` (`user_id`,`status`);