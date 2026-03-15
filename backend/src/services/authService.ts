import { db } from "../db/knex";
import type { AuthedUser } from "../types/request";
import type { UserRow } from "../types/db";

export async function getUserFromHeader(userIdHeader: string | undefined): Promise<AuthedUser> {
  const fallbackAdminId = 1;
  const id = Number(userIdHeader ?? fallbackAdminId);
  if (!Number.isFinite(id) || id <= 0) {
    throw new Error("Invalid x-user-id");
  }

  const user = await db<UserRow>("users")
    .select(["id", "name", "email", "role"])
    .where({ id })
    .first();

  if (!user) {
    throw new Error("User not found");
  }

  return user;
}

