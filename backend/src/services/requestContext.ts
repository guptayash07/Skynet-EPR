import type { NextFunction, Request, Response } from "express";
import { getUserFromHeader } from "./authService";

export async function attachUser(req: Request, res: Response, next: NextFunction) {
  try {
    req.user = await getUserFromHeader(req.header("x-user-id") ?? undefined);
    next();
  } catch (err) {
    res.status(401).json({ message: err instanceof Error ? err.message : "Unauthorized" });
  }
}

