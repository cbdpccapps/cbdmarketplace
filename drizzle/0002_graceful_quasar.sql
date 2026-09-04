ALTER TABLE `listings` ADD `owner_contact` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `owner_contact_private` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `commission_info` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `commission_info_private` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `internal_notes` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `internal_notes_private` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `is_management` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `listing_relationship` text DEFAULT 'Direct to Owner' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `size_requirement` text DEFAULT 'Not provided' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `lease_duration` text DEFAULT 'Not provided' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `notes` text DEFAULT 'Not provided' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `is_management` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `client_status` text DEFAULT 'New Client' NOT NULL;