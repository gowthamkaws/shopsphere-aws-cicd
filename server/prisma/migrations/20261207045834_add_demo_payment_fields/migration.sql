-- AlterTable
ALTER TABLE `Order` ADD COLUMN `paymentMethod` ENUM('UPI_DEMO', 'CARD_DEMO', 'COD') NULL,
    ADD COLUMN `paymentStatus` ENUM('PENDING', 'SUCCESS') NULL;
