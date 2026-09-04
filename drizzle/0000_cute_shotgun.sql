CREATE TABLE `listing_photos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`listing_id` integer NOT NULL,
	`owner_id` integer NOT NULL,
	`object_key` text NOT NULL,
	`filename` text NOT NULL,
	`mime_type` text NOT NULL,
	`category` text DEFAULT 'AI suggestion' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_cover` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`owner_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `listing_photos_listing_idx` ON `listing_photos` (`listing_id`);--> statement-breakpoint
CREATE TABLE `listings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`owner_id` integer,
	`owner_name` text NOT NULL,
	`title` text NOT NULL,
	`location` text NOT NULL,
	`price` real DEFAULT 0 NOT NULL,
	`price_label` text DEFAULT 'Not provided' NOT NULL,
	`transaction` text DEFAULT 'For Lease' NOT NULL,
	`category` text DEFAULT 'Commercial' NOT NULL,
	`type` text DEFAULT 'Not provided' NOT NULL,
	`area` real DEFAULT 0 NOT NULL,
	`beds` integer,
	`baths` integer,
	`parking` integer DEFAULT 0 NOT NULL,
	`furnishing` text DEFAULT 'Not provided' NOT NULL,
	`availability` text DEFAULT 'Not provided' NOT NULL,
	`cover_url` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`raw_text` text DEFAULT '' NOT NULL,
	`private_notes` text DEFAULT '' NOT NULL,
	`missing_count` integer DEFAULT 0 NOT NULL,
	`is_locked` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `listings_owner_idx` ON `listings` (`owner_id`);--> statement-breakpoint
CREATE INDEX `listings_location_idx` ON `listings` (`location`);--> statement-breakpoint
CREATE INDEX `listings_locked_idx` ON `listings` (`is_locked`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`normalized_name` text NOT NULL,
	`password_hash` text NOT NULL,
	`password_salt` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_normalized_name_idx` ON `profiles` (`normalized_name`);--> statement-breakpoint
CREATE TABLE `requirements` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`owner_id` integer,
	`owner_name` text NOT NULL,
	`client` text NOT NULL,
	`need` text NOT NULL,
	`transaction` text DEFAULT 'For Lease' NOT NULL,
	`category` text DEFAULT 'Commercial' NOT NULL,
	`type` text DEFAULT 'Not provided' NOT NULL,
	`location` text DEFAULT 'Not provided' NOT NULL,
	`min_area` real,
	`max_area` real,
	`max_budget` real,
	`budget_label` text DEFAULT 'Not provided' NOT NULL,
	`move_in` text DEFAULT 'Not provided' NOT NULL,
	`raw_text` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'Active' NOT NULL,
	`is_urgent` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `requirements_location_idx` ON `requirements` (`location`);--> statement-breakpoint
CREATE INDEX `requirements_owner_idx` ON `requirements` (`owner_id`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` integer NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `sessions_profile_idx` ON `sessions` (`profile_id`);
--> statement-breakpoint
INSERT INTO `listings` (`owner_name`,`title`,`location`,`price`,`price_label`,`transaction`,`category`,`type`,`area`,`beds`,`baths`,`parking`,`furnishing`,`availability`,`cover_url`,`description`,`missing_count`,`is_locked`,`created_at`) VALUES
('Jason Ayo','Grand Hyatt South Residences · 2BR','Bonifacio Global City, Taguig',200000,'₱200,000 / month','For Lease','Residential','Condominium',134,2,2,1,'Fully furnished','Ready for occupancy','https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85','A refined two-bedroom home with expansive living areas and hotel-level amenities in the heart of BGC.',0,0,'2026-08-14 08:00:00'),
('Arthur Belarmino','Trium Square · Fitted Office','Pasay City, Metro Manila',810920,'₱800 / sqm + VAT','For Lease','Commercial','Office',1013.65,NULL,2,8,'Fully fitted','Available now','https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85','Large-format fitted workplace with premium shared amenities, 24/7 access and full backup power.',0,0,'2026-08-13 08:00:00'),
('Jason Ayo','Alta Mira · Taal View Residential Lot','Tagaytay Midlands, Cavite',24850000,'₱24,850,000','For Sale','Residential','Vacant Lot',994,NULL,NULL,0,'Not applicable','Available','https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=85','A serene elevated residential lot with a Taal Lake view from the future second floor.',0,0,'2026-08-12 08:00:00'),
('Jasper Olaybar','Carmona Logistics Warehouse','Southwoods, Carmona, Cavite',600250,'₱250 / sqm','For Lease','Warehouse','Industrial Warehouse',2963,NULL,NULL,12,'Bare','September 2026','https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=85','Strategic warehouse compound with loading docks, office component and direct expressway access.',2,0,'2026-08-11 08:00:00'),
('Lyra Rahman','One World Place · Prime Office','Bonifacio Global City, Taguig',253575,'₱253,575 / month','For Lease','Commercial','Office',209.4,NULL,NULL,3,'Warm shell','Ready for occupancy','https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=85','A bright and efficient office address in one of BGC’s most connected business districts.',0,0,'2026-08-10 08:00:00'),
('Arthur Belarmino','One Serendra West · 1BR','Bonifacio Global City, Taguig',140000,'₱140,000 / month','For Lease','Residential','Condominium',84,1,1,1,'Fully furnished','Available now','https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=85','Spacious one-bedroom residence beside High Street with resort-style Serendra amenities.',0,0,'2026-08-09 08:00:00'),
('Jasper Olaybar','Central Bay Plaza · Office Suite','Aseana City, Parañaque',92372,'₱650 / sqm + VAT','For Lease','Commercial','Office',142.11,NULL,NULL,2,'Bare','Available now','https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=85','Flexible office suite beside PITX with easy access to NAIA and major southern business districts.',1,0,'2026-08-08 08:00:00'),
('Lyra Rahman','West Gallery Place · 2BR','Bonifacio Global City, Taguig',150000,'₱150,000 / month','For Lease','Residential','Condominium',92,2,2,1,'Fully furnished','Ready for occupancy','https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=1200&q=85','Contemporary two-bedroom residence with refined finishes near Bonifacio High Street.',0,0,'2026-08-07 08:00:00');
--> statement-breakpoint
INSERT INTO `requirements` (`owner_name`,`client`,`need`,`transaction`,`category`,`type`,`location`,`min_area`,`max_area`,`max_budget`,`budget_label`,`move_in`,`status`,`is_urgent`,`created_at`) VALUES
('Jason Ayo','Airconditioning Supplier HQ','Fully fitted office · 200–250 sqm','For Lease','Commercial','Office','BGC / Makati',200,250,300000,'Up to ₱300,000 / month','September 2026','Active',1,'2026-08-14 09:00:00'),
('Lyra Rahman','Cosmetics Distribution Group','Presentable warehouse · 800–1,200 sqm','For Lease','Warehouse','Industrial Warehouse','Pasig / Taguig',800,1200,450000,'₱300,000–₱450,000','Q4 2026','Active',0,'2026-08-13 09:00:00'),
('Arthur Belarmino','Michael Cinco Haute Couture','Ground-floor retail · 500–1,000 sqm','For Lease','Commercial','Retail','Prime Metro Manila',500,1000,NULL,'Flexible','2026','Active',1,'2026-08-12 09:00:00'),
('Jasper Olaybar','Security Agency','Office · 100–150 sqm','For Lease','Commercial','Office','Near NAIA / Terminal 3',100,150,NULL,'Not provided','Not provided','Paused',0,'2026-08-11 09:00:00');
