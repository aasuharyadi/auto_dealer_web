import { desc, eq } from "drizzle-orm";

import type { AppDatabase } from "../client";
import { media } from "../schema/media";

export async function getAllMedia(db: AppDatabase) {
  return db
    .select()
    .from(media)
    .orderBy(desc(media.createdAt));
}

export async function getMediaById(
  db: AppDatabase,
  id: string,
) {
  const [result] = await db
    .select()
    .from(media)
    .where(eq(media.id, id))
    .limit(1);

  return result ?? null;
}

export async function getMediaByR2Key(
  db: AppDatabase,
  r2Key: string,
) {
  const [result] = await db
    .select()
    .from(media)
    .where(eq(media.r2Key, r2Key))
    .limit(1);

  return result ?? null;
}

export async function createMediaRecord(
  db: AppDatabase,
  data: typeof media.$inferInsert,
) {
  const [result] = await db
    .insert(media)
    .values(data)
    .returning();

  return result;
}

export async function deleteMediaRecord(
  db: AppDatabase,
  id: string,
) {
  const [result] = await db
    .delete(media)
    .where(eq(media.id, id))
    .returning();

  return result ?? null;
}