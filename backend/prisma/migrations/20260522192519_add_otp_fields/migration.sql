-- AlterTable
ALTER TABLE `users` ADD COLUMN `otp` VARCHAR(191) NULL,
    ADD COLUMN `otp_expiry` DATETIME(3) NULL,
    MODIFY `password_hash` VARCHAR(191) NULL;
