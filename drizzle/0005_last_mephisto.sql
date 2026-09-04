CREATE TABLE `requirement_photos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`requirement_id` integer NOT NULL,
	`owner_id` integer NOT NULL,
	`object_key` text NOT NULL,
	`filename` text NOT NULL,
	`mime_type` text NOT NULL,
	`category` text DEFAULT 'Reference image' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_cover` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`owner_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `requirement_photos_requirement_idx` ON `requirement_photos` (`requirement_id`);--> statement-breakpoint
ALTER TABLE `requirements` ADD `client_contact` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `client_contact_private` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `internal_notes` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `internal_notes_private` integer DEFAULT true NOT NULL;