
import type { AppDatabase } from "../db/client";

import {
  createMediaRecord,
  deleteMediaRecord,
  getAllMedia,
  getMediaById,
  getMediaByR2Key,
  getProductsUsingMedia,
  updateMediaRecord
} from "../db/repositories/media";

export async function getMediaForAdmin(db: AppDatabase) {
  return getAllMedia(db);
}

export async function getMediaDetail(
  db: AppDatabase,
  id: string,
) {
  return getMediaById(db, id);
}

export async function updateMediaAltText(
  db: AppDatabase,
  id: string,
  altText: string | null,
) {
  const existingMedia = await getMediaById(db, id);

  if (!existingMedia) {
    throw new Error("Media not found.");
  }

  if (altText !== null && altText.length > 500) {
    throw new Error("Alt text must not exceed 500 characters.");
  }

  return updateMediaRecord(db, id, {
    altText,
    updatedAt: new Date(),
  });
}

export async function createMedia(
  db: AppDatabase,
  data: {
    id: string;
    filename: string;
    originalName: string;
    mimeType: string;
    size: number;
    r2Key: string;
    altText?: string | null;
  },
) {
  if (!data.filename.trim()) {
    throw new Error("Filename is required.");
  }

  if (!data.originalName.trim()) {
    throw new Error("Original filename is required.");
  }

  if (!data.mimeType.trim()) {
    throw new Error("MIME type is required.");
  }

  if (!Number.isInteger(data.size) || data.size <= 0) {
    throw new Error("File size must be greater than zero.");
  }

  if (!data.r2Key.trim()) {
    throw new Error("R2 key is required.");
  }

  const existingMedia = await getMediaByR2Key(db, data.r2Key);

  if (existingMedia) {
    throw new Error("Media object already exists.");
  }

  const now = new Date();

  return createMediaRecord(db, {
    ...data,
    createdAt: now,
    updatedAt: now,
  });
}

export async function deleteMediaWithR2(
  db: AppDatabase,
  bucket: R2Bucket,
  id: string,
) {
  const existingMedia = await getMediaById(db, id);

  if (!existingMedia) {
    throw new Error("Media not found.");
  }

  const linkedProducts = await getProductsUsingMedia(db, id);

  if (linkedProducts.length > 0) {
    const productNames = linkedProducts
      .map((product) => product.name)
      .join(", ");

    throw new Error(
      `MEDIA_IN_USE:${productNames}`,
    );
  }

  await bucket.delete(existingMedia.r2Key);

  const deletedMedia = await deleteMediaRecord(db, id);

  if (!deletedMedia) {
    throw new Error(
      "R2 object deleted, but media metadata could not be deleted. Retry the operation.",
    );
  }

  return deletedMedia;
}
