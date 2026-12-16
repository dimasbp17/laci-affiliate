CREATE TABLE `produk` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`shop_id` text NOT NULL,
	`item_id` text NOT NULL,
	`nama` text NOT NULL,
	`link_asli` text NOT NULL,
	`link_affiliate` text,
	`harga` integer,
	`kategori` text,
	`catatan` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `produk_user_shop_item_idx` ON `produk` (`user_id`,`shop_id`,`item_id`);--> statement-breakpoint
CREATE INDEX `produk_user_created_idx` ON `produk` (`user_id`,`created_at`);