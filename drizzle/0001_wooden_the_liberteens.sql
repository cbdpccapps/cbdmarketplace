ALTER TABLE `listings` ADD `is_sample` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `requirements` ADD `is_sample` integer DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `listings` SET `is_sample` = true WHERE `title` IN (
  'Grand Hyatt South Residences · 2BR',
  'Trium Square · Fitted Office',
  'Alta Mira · Taal View Residential Lot',
  'Carmona Logistics Warehouse',
  'One World Place · Prime Office',
  'One Serendra West · 1BR',
  'Central Bay Plaza · Office Suite',
  'West Gallery Place · 2BR'
);--> statement-breakpoint
UPDATE `requirements` SET `is_sample` = true WHERE `client` IN (
  'Airconditioning Supplier HQ',
  'Cosmetics Distribution Group',
  'Michael Cinco Haute Couture',
  'Security Agency'
);
