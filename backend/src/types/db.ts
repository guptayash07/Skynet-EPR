export type UserRole = "student" | "instructor" | "admin";
export type EnrollmentStatus = "active" | "completed" | "dropped";
export type EprRoleType = "student" | "instructor";
export type EprStatus = "draft" | "submitted" | "archived";

export type UserRow = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
};

export type CourseRow = {
  id: number;
  name: string;
  license_type: string;
  total_required_hours: string; // numeric comes back as string in pg
};

export type EnrollmentRow = {
  id: number;
  student_id: number;
  course_id: number;
  start_date: string; // date
  status: EnrollmentStatus;
};

export type EprRecordRow = {
  id: number;
  person_id: number;
  evaluator_id: number;
  role_type: EprRoleType;
  period_start: string; // date
  period_end: string; // date
  overall_rating: number;
  technical_skills_rating: number;
  non_technical_skills_rating: number;
  remarks: string | null;
  status: EprStatus;
  created_at: Date;
  updated_at: Date;
};

