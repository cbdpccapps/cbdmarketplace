CREATE TABLE `app_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value_hash` text NOT NULL,
	`value_salt` text NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
INSERT INTO `app_settings` (`key`, `value_hash`, `value_salt`)
VALUES (
	'backup_passphrase',
	'168ea48ace926ff5d29d487968db35ce7e9ba2c9c4d2c9bccd57fbd5e2849257',
	'422a6b72d07793b03a45f8a2970635af'
);
--> statement-breakpoint
ALTER TABLE `listings` ADD `intended_use` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `ceiling_height` real;--> statement-breakpoint
ALTER TABLE `listings` ADD `truck_access` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `loading_bays` integer;--> statement-breakpoint
ALTER TABLE `listings` ADD `power_requirement` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `office_component` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `flood_free` integer;--> statement-breakpoint
ALTER TABLE `listings` ADD `workstations` integer;--> statement-breakpoint
ALTER TABLE `listings` ADD `private_rooms` integer;--> statement-breakpoint
ALTER TABLE `listings` ADD `meeting_rooms` integer;--> statement-breakpoint
ALTER TABLE `listings` ADD `operating_hours` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `backup_power` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `frontage` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `floor_level` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `listings` ADD `food_use_allowed` integer;
