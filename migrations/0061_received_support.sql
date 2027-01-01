ALTER TABLE `funding_snapshots` ADD `received_cents` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- The old recurring amount tracked commitments, not confirmed receipts.
UPDATE `funding_snapshots` SET `received_cents` = `one_time_cents`;--> statement-breakpoint
ALTER TABLE `users` DROP COLUMN `supporter_monthly_paid_at`;
