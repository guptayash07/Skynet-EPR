import type { Request, Response } from "express";
import { z } from "zod";
import {
  createEpr,
  getEprById,
  getEprSummary,
  getUserBasic,
  listEprsForPerson,
  suggestRemarks,
  updateEpr
} from "../services/eprService";
import type { EprRoleType, EprStatus } from "../types/db";

const listQuerySchema = z.object({
  personId: z.coerce.number().int().positive()
});

const createSchema = z.object({
  personId: z.number().int().positive(),
  evaluatorId: z.number().int().positive(),
  roleType: z.enum(["student", "instructor"]),
  periodStart: z.string().min(1),
  periodEnd: z.string().min(1),
  overallRating: z.number().int().min(1).max(5),
  technicalSkillsRating: z.number().int().min(1).max(5),
  nonTechnicalSkillsRating: z.number().int().min(1).max(5),
  remarks: z.string().optional().nullable(),
  status: z.enum(["draft", "submitted", "archived"])
});

const patchSchema = z
  .object({
    overallRating: z.number().int().min(1).max(5).optional(),
    technicalSkillsRating: z.number().int().min(1).max(5).optional(),
    nonTechnicalSkillsRating: z.number().int().min(1).max(5).optional(),
    remarks: z.string().optional().nullable(),
    status: z.enum(["draft", "submitted", "archived"]).optional()
  })
  .refine((v) => Object.keys(v).length > 0, { message: "No fields to update" });

const assistSchema = z.object({
  overallRating: z.number().int().min(1).max(5),
  technicalSkillsRating: z.number().int().min(1).max(5),
  nonTechnicalSkillsRating: z.number().int().min(1).max(5)
});

function forbid(res: Response) {
  return res.status(403).json({ message: "Forbidden" });
}

function parseDate(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function listEprs(req: Request, res: Response) {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ message: "personId is required" });
  }
  const personId = parsed.data.personId;
  const user = req.user!;

  if (user.role === "student" && user.id !== personId) {
    return forbid(res);
  }

  const evaluatorFilter =
    user.role === "instructor" && user.id !== personId ? { evaluatorId: user.id } : undefined;

  const records = await listEprsForPerson(personId, evaluatorFilter);
  return res.json(records);
}

export async function getEprDetail(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid id" });
  }

  const user = req.user!;
  const record = await getEprById(id);
  if (!record) return res.status(404).json({ message: "Not found" });

  if (user.role === "student" && record.person_id !== user.id) {
    return forbid(res);
  }
  if (user.role === "instructor" && record.person_id !== user.id && record.evaluator_id !== user.id) {
    return forbid(res);
  }

  const [person, evaluator] = await Promise.all([
    getUserBasic(record.person_id),
    getUserBasic(record.evaluator_id)
  ]);

  return res.json({
    ...record,
    person: person ? { id: person.id, name: person.name, email: person.email, role: person.role } : null,
    evaluator: evaluator
      ? { id: evaluator.id, name: evaluator.name, email: evaluator.email, role: evaluator.role }
      : null
  });
}

export async function createEprRecord(req: Request, res: Response) {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid request body" });
  }

  const user = req.user!;
  const {
    personId,
    evaluatorId,
    roleType,
    periodStart,
    periodEnd,
    overallRating,
    technicalSkillsRating,
    nonTechnicalSkillsRating,
    remarks,
    status
  } = parsed.data;

  const start = parseDate(periodStart);
  const end = parseDate(periodEnd);
  if (!start || !end) return res.status(400).json({ message: "Invalid periodStart/periodEnd" });
  if (end.getTime() < start.getTime()) return res.status(400).json({ message: "periodEnd must be >= periodStart" });

  const person = await getUserBasic(personId);
  const evaluator = await getUserBasic(evaluatorId);
  if (!person) return res.status(400).json({ message: "personId must exist" });
  if (!evaluator) return res.status(400).json({ message: "evaluatorId must exist" });

  if (user.role === "student") return forbid(res);

  if (user.role === "instructor") {
    if (user.id !== evaluatorId) return forbid(res);
    if (roleType !== "student") return forbid(res);
    if (person.role !== "student") return forbid(res);
  }

  const row = await createEpr({
    personId,
    evaluatorId,
    roleType: roleType as EprRoleType,
    periodStart: periodStart.slice(0, 10),
    periodEnd: periodEnd.slice(0, 10),
    overallRating,
    technicalSkillsRating,
    nonTechnicalSkillsRating,
    remarks: remarks ?? null,
    status: status as EprStatus
  });

  return res.status(201).json(row);
}

export async function patchEprRecord(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid id" });
  }

  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid request body" });
  }

  const user = req.user!;
  const record = await getEprById(id);
  if (!record) return res.status(404).json({ message: "Not found" });

  if (user.role === "student") return forbid(res);
  if (user.role === "instructor" && record.evaluator_id !== user.id) return forbid(res);

  const updated = await updateEpr(id, parsed.data);
  return res.json(updated);
}

export async function getEprSummaryByPerson(req: Request, res: Response) {
  const personId = Number(req.params.personId);
  if (!Number.isFinite(personId) || personId <= 0) {
    return res.status(400).json({ message: "Invalid personId" });
  }

  const user = req.user!;
  if (user.role === "student" && user.id !== personId) return forbid(res);

  // For instructors, allow snapshot for self or for students (filtered to what they wrote isn't required by spec)
  const person = await getUserBasic(personId);
  if (!person) return res.status(404).json({ message: "Not found" });

  const summary = await getEprSummary(personId);
  return res.json({
    personId,
    roleType: (person.role === "admin" ? "instructor" : person.role) as EprRoleType,
    averageOverallRating: summary.averageOverallRating,
    averageTechnicalRating: summary.averageTechnicalRating,
    averageNonTechnicalRating: summary.averageNonTechnicalRating,
    eprCount: summary.eprCount,
    lastThreePeriods: summary.lastThreePeriods
  });
}

export async function assistSuggestedRemarks(req: Request, res: Response) {
  const parsed = assistSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid request body" });
  }
  return res.json(suggestRemarks(parsed.data));
}

