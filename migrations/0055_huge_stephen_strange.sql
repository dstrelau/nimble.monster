ALTER TABLE `items` ADD `type` text DEFAULT 'unspecified' NOT NULL;--> statement-breakpoint
ALTER TABLE `items` ADD `damage` text;--> statement-breakpoint
ALTER TABLE `items` ADD `defense` text;--> statement-breakpoint
ALTER TABLE `items` ADD `charges` integer;--> statement-breakpoint
ALTER TABLE `items` ADD `cost` text;--> statement-breakpoint
ALTER TABLE `items` ADD `slots` integer;