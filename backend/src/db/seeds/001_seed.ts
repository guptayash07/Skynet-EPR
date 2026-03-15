import type { Knex } from "knex";

export async function seed(knex: Knex): Promise<void> {

  // Clear tables in correct order (because of foreign keys)
  await knex("epr_records").del();
  await knex("enrollments").del();
  await knex("courses").del();
  await knex("users").del();

  // USERS
  await knex("users").insert([
    { id: 1, name: "Ava Admin", email: "admin@skynet.com", role: "admin" },
    { id: 2, name: "Captain John", email: "john@skynet.com", role: "instructor" },
    { id: 3, name: "Captain Sarah", email: "sarah@skynet.com", role: "instructor" },

    { id: 4, name: "Student Alex", email: "alex@student.com", role: "student" },
    { id: 5, name: "Student Mike", email: "mike@student.com", role: "student" },
    { id: 6, name: "Student Emma", email: "emma@student.com", role: "student" },
    { id: 7, name: "Student Ryan", email: "ryan@student.com", role: "student" },
    { id: 8, name: "Student Sophia", email: "sophia@student.com", role: "student" }
  ]);

  // COURSES
  await knex("courses").insert([
    {
      id: 1,
      name: "CPL Integrated",
      license_type: "CPL",
      total_required_hours: 200
    },
    {
      id: 2,
      name: "Private Pilot License",
      license_type: "PPL",
      total_required_hours: 60
    }
  ]);

  // ENROLLMENTS
  await knex("enrollments").insert([
    { id: 1, student_id: 4, course_id: 1, start_date: "2025-01-10", status: "active" },
    { id: 2, student_id: 5, course_id: 1, start_date: "2025-01-12", status: "active" },
    { id: 3, student_id: 6, course_id: 2, start_date: "2025-02-01", status: "active" },
    { id: 4, student_id: 7, course_id: 2, start_date: "2025-02-10", status: "completed" },
    { id: 5, student_id: 8, course_id: 1, start_date: "2025-01-20", status: "active" }
  ]);

  // EPR RECORDS
  await knex("epr_records").insert([
    {
      id: 1,
      person_id: 4,
      evaluator_id: 2,
      role_type: "student",
      period_start: "2025-01-01",
      period_end: "2025-03-01",
      overall_rating: 4,
      technical_skills_rating: 4,
      non_technical_skills_rating: 5,
      remarks: "Good progress and strong CRM skills",
      status: "submitted"
    },
    {
      id: 2,
      person_id: 5,
      evaluator_id: 3,
      role_type: "student",
      period_start: "2025-01-01",
      period_end: "2025-03-01",
      overall_rating: 3,
      technical_skills_rating: 3,
      non_technical_skills_rating: 4,
      remarks: "Needs improvement in checklist discipline",
      status: "draft"
    },
    {
      id: 3,
      person_id: 2,
      evaluator_id: 1,
      role_type: "instructor",
      period_start: "2025-01-01",
      period_end: "2025-03-01",
      overall_rating: 5,
      technical_skills_rating: 5,
      non_technical_skills_rating: 4,
      remarks: "Excellent instructor performance",
      status: "submitted"
    }
  ]);

}