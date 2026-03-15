import { db } from "../db/knex";
import type { UserRole } from "../types/db";

export type PeopleDirectoryItem =
  | {
      id: number;
      name: string;
      email: string;
      role: "student";
      course_name: string | null;
      status: string | null;
    }
  | {
      id: number;
      name: string;
      email: string;
      role: "instructor";
      total_eprs_written: number;
    };

type PeopleQuery = {
  role?: Exclude<UserRole, "admin">;
  search?: string;
};

export async function listPeopleDirectory(query: PeopleQuery): Promise<PeopleDirectoryItem[]> {
  const role = query.role;
  const search = query.search?.trim();

  if (role === "student") {
    const rows: Array<{
      id: number;
      name: string;
      email: string;
      role: "student";
      course_name: string | null;
      status: string | null;
    }> = await db("users as u")
      .select([
        "u.id",
        "u.name",
        "u.email",
        "u.role",
        db.raw(`c.name as course_name`),
        db.raw(`e.status as status`)
      ])
      .leftJoin(db.raw(`enrollments e on e.id = (
        select e2.id from enrollments e2
        where e2.student_id = u.id
        order by e2.start_date desc
        limit 1
      )`))
      .leftJoin("courses as c", "c.id", db.raw(`"e"."course_id"`))
      .where("u.role", "student")
      .modify((qb) => {
        if (search) {
          qb.andWhere((inner) => {
            inner.whereILike("u.name", `%${search}%`).orWhereILike("u.email", `%${search}%`);
          });
        }
      })
      .orderBy("u.name", "asc");

    return rows.map((r): PeopleDirectoryItem => ({
      id: r.id,
      name: r.name,
      email: r.email,
      role: "student",
      course_name: r.course_name ?? null,
      status: r.status ?? null
    }));
  }

  if (role === "instructor") {
    const rows: Array<{
      id: number;
      name: string;
      email: string;
      role: "instructor";
      total_eprs_written: string | number;
    }> = await db("users as u")
      .select(["u.id", "u.name", "u.email", "u.role"])
      .count({ total_eprs_written: "er.id" })
      .leftJoin("epr_records as er", "er.evaluator_id", "u.id")
      .where("u.role", "instructor")
      .modify((qb) => {
        if (search) {
          qb.andWhere((inner) => {
            inner.whereILike("u.name", `%${search}%`).orWhereILike("u.email", `%${search}%`);
          });
        }
      })
      .groupBy(["u.id", "u.name", "u.email", "u.role"])
      .orderBy("u.name", "asc");

    return rows.map((r): PeopleDirectoryItem => ({
      id: r.id,
      name: r.name,
      email: r.email,
      role: "instructor",
      total_eprs_written: Number(r.total_eprs_written ?? 0)
    }));
  }

  // default: return both students and instructors (admins excluded), with role-specific fields
  const students = await listPeopleDirectory({ role: "student", search });
  const instructors = await listPeopleDirectory({ role: "instructor", search });
  return [...students, ...instructors];
}

