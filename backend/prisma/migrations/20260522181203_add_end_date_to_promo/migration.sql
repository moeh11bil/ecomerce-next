/*
  Warnings:

  - Added the required column `endDate` to the `promos` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `promos` ADD COLUMN `endDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);
