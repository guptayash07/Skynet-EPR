import { db } from "../db/knex";
import type { EprRecordRow, EprRoleType, EprStatus, UserRow } from "../types/db";

export type EprListItem = Pick<
  EprRecordRow,
  | "id"
  | "person_id"
  | "evaluator_id"
  | "role_type"
  | "period_start"
  | "period_end"
  | "overall_rating"
  | "technical_skills_rating"
  | "non_technical_skills_rating"
  | "remarks"
  | "status"
  | "created_at"
  | "updated_at"
>;

export async function getUserBasic(id: number) {
  return db<UserRow>("users").select(["id", "name", "email", "role"]).where({ id }).first();
}

export async function listEprsForPerson(personId: number, opts?: { evaluatorId?: number }) {
  const qb = db<EprRecordRow>("epr_records")
    .select("*")
    .where({ person_id: personId })
    .orderBy("period_start", "desc");

  if (opts?.evaluatorId) {
    qb.andWhere({ evaluator_id: opts.evaluatorId });
  }

  return qb;
}

export async function getEprById(id: number) {
  return db<EprRecordRow>("epr_records").select("*").where({ id }).first();
}

export async function createEpr(input: {
  personId: number;
  evaluatorId: number;
  roleType: EprRoleType;
  periodStart: string;
  periodEnd: string;
  overallRating: number;
  technicalSkillsRating: number;
  nonTechnicalSkillsRating: number;
  remarks: string | null;
  status: EprStatus;
}) {
  const [row] = await db<EprRecordRow>("epr_records")
    .insert({
      person_id: input.personId,
      evaluator_id: input.evaluatorId,
      role_type: input.roleType,
      period_start: input.periodStart,
      period_end: input.periodEnd,
      overall_rating: input.overallRating,
      technical_skills_rating: input.technicalSkillsRating,
      non_technical_skills_rating: input.nonTechnicalSkillsRating,
      remarks: input.remarks,
      status: input.status,
      created_at: db.fn.now(),
      updated_at: db.fn.now()
    })
    .returning("*");
  return row;
}

export async function updateEpr(
  id: number,
  patch: Partial<{
    overallRating: number;
    technicalSkillsRating: number;
    nonTechnicalSkillsRating: number;
    remarks: string | null;
    status: EprStatus;
  }>
) {
  const update: Partial<EprRecordRow> = {
    updated_at: db.fn.now() as unknown as Date
  };
  if (patch.overallRating != null) update.overall_rating = patch.overallRating;
  if (patch.technicalSkillsRating != null) update.technical_skills_rating = patch.technicalSkillsRating;
  if (patch.nonTechnicalSkillsRating != null)
    update.non_technical_skills_rating = patch.nonTechnicalSkillsRating;
  if (patch.remarks !== undefined) update.remarks = patch.remarks;
  if (patch.status != null) update.status = patch.status;

  const [row] = await db<EprRecordRow>("epr_records").where({ id }).update(update).returning("*");
  return row;
}

export async function getEprSummary(personId: number) {
  const agg = await db<EprRecordRow>("epr_records")
    .where({ person_id: personId })
    .avg({
      averageOverallRating: "overall_rating",
      averageTechnicalRating: "technical_skills_rating",
      averageNonTechnicalRating: "non_technical_skills_rating"
    })
    .count({ eprCount: "*" })
    .first();

  const lastThree = await db<EprRecordRow>("epr_records")
    .select(["period_start", "period_end", "overall_rating", "status"])
    .where({ person_id: personId })
    .orderBy("period_start", "desc")
    .limit(3);

  return {
    personId,
    averageOverallRating: agg?.averageOverallRating ? Number(agg.averageOverallRating) : 0,
    averageTechnicalRating: agg?.averageTechnicalRating ? Number(agg.averageTechnicalRating) : 0,
    averageNonTechnicalRating: agg?.averageNonTechnicalRating ? Number(agg.averageNonTechnicalRating) : 0,
    eprCount: agg?.eprCount ? Number(agg.eprCount) : 0,
    lastThreePeriods: lastThree.map((r) => ({
      periodStart: r.period_start,
      periodEnd: r.period_end,
      overallRating: r.overall_rating,
      status: r.status
    }))
  };
}

export function suggestRemarks(input: {
  overallRating: number;
  technicalSkillsRating: number;
  nonTechnicalSkillsRating: number;
}) {
  const avg = (input.overallRating + input.technicalSkillsRating + input.nonTechnicalSkillsRating) / 3;

  if (avg >= 4.5) {
    return {
      suggestedRemarks:
        "Outstanding performance across technical and non-technical domains. Demonstrates excellent CRM, communication, and checklist discipline. Maintain these standards and continue mentoring others."
    };
  }
  if (avg >= 3.5) {
    return {
      suggestedRemarks:
        "Strong overall performance. Continue building consistency under workload and keep reinforcing good CRM and communication habits. Focus on small refinements to further improve standardization."
    };
  }
  if (avg >= 2.5) {
    return {
      suggestedRemarks:
        "Progressing but needs more consistency. Prioritize checklist discipline, briefings, and workload management. Use clear callouts and deliberate pacing to stabilize performance."
    };
  }

  return {
    suggestedRemarks:
      "Performance indicates significant improvement opportunities. Recommend focused practice on fundamentals, checklist usage, and communication. Break tasks down, slow the tempo, and seek frequent coaching and structured debriefs."
  };
}

