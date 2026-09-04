ALTER TABLE `profiles` ADD `is_admin` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `bedrooms` integer;--> statement-breakpoint
ALTER TABLE `requirements` ADD `bathrooms` real;--> statement-breakpoint
ALTER TABLE `requirements` ADD `parking_spaces` integer;--> statement-breakpoint
ALTER TABLE `requirements` ADD `intended_use` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `ceiling_height` real;--> statement-breakpoint
ALTER TABLE `requirements` ADD `truck_access` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `loading_bays` integer;--> statement-breakpoint
ALTER TABLE `requirements` ADD `power_requirement` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `office_component` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `flood_free` integer;--> statement-breakpoint
ALTER TABLE `requirements` ADD `workstations` integer;--> statement-breakpoint
ALTER TABLE `requirements` ADD `private_rooms` integer;--> statement-breakpoint
ALTER TABLE `requirements` ADD `meeting_rooms` integer;--> statement-breakpoint
ALTER TABLE `requirements` ADD `operating_hours` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `backup_power` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `frontage` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `floor_level` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `food_use_allowed` integer;--> statement-breakpoint
UPDATE `profiles` SET `is_admin` = true WHERE `id` = (SELECT MIN(`id`) FROM `profiles`);
