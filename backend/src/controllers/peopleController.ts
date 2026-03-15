import type { Request, Response } from "express";
import { z } from "zod";
import { listPeopleDirectory } from "../services/peopleService";

const querySchema = z.object({
  role: z.enum(["student", "instructor"]).optional(),
  search: z.string().optional()
});

export async function getPeople(req: Request, res: Response) {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid query parameters" });
  }

  const people = await listPeopleDirectory({
    role: parsed.data.role,
    search: parsed.data.search
  });

  return res.json(
    people.map((p) => {
      if (p.role === "student") {
        return {
          id: p.id,
          name: p.name,
          email: p.email,
          role: p.role,
          course_name: p.course_name,
          status: p.status
        };
      }
      return {
        id: p.id,
        name: p.name,
        email: p.email,
        role: p.role,
        total_eprs_written: p.total_eprs_written
      };
    })
  );
}

