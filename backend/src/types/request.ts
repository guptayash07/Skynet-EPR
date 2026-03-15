import type { UserRow } from "./db";

export type AuthedUser = Pick<UserRow, "id" | "name" | "email" | "role">;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
    interface Request {
      user?: AuthedUser;
    }
  }
}

