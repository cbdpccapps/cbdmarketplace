ALTER TABLE `listings` ADD `listing_status` text DEFAULT 'Active' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `unit_requirement` text DEFAULT 'Not provided' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `furnishing` text DEFAULT 'Not provided' NOT NULL;