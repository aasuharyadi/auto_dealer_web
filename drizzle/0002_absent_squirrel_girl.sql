ALTER TABLE `products`
ADD `image_media_id` text
REFERENCES `media`(`id`)
ON DELETE SET NULL;