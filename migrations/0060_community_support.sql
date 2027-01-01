CREATE TABLE `funding_snapshots` (
	`month` text PRIMARY KEY NOT NULL,
	`goal_cents` integer NOT NULL,
	`recurring_cents` integer NOT NULL,
	`monthly_supporters` integer NOT NULL,
	`one_time_cents` integer NOT NULL,
	`expenses` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `support_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`reference` text NOT NULL,
	`user_id` text,
	`amount_cents` integer NOT NULL,
	`refunded_cents` integer DEFAULT 0 NOT NULL,
	`currency` text NOT NULL,
	`recurring` integer NOT NULL,
	`paid_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE cascade ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_support_payments_user` ON `support_payments` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `support_payments_source_reference_unique` ON `support_payments` (`source`,`reference`);--> statement-breakpoint
CREATE TABLE `support_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`show_funding` integer NOT NULL,
	`campaign_start` text,
	`campaign_end` text
);
--> statement-breakpoint
CREATE TABLE `supporter_grants` (
	`user_id` text PRIMARY KEY NOT NULL,
	`level` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `users` ADD `supporter_level` text;--> statement-breakpoint
ALTER TABLE `users` ADD `supporter_monthly_paid_at` text;--> statement-breakpoint
ALTER TABLE `users` ADD `hide_supporter_badge` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `hide_from_supporters` integer DEFAULT false NOT NULL;