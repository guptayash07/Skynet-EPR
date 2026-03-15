export type PersonRole = "student" | "instructor";

export type StudentDirectoryItem = {
  id: number;
  name: string;
  email: string;
  role: "student";
  course_name: string | null;
  status: string | null;
};

export type InstructorDirectoryItem = {
  id: number;
  name: string;
  email: string;
  role: "instructor";
  total_eprs_written: number;
};

export type PeopleDirectoryItem = StudentDirectoryItem | InstructorDirectoryItem;

export type EprRecord = {
  id: number;
  person_id: number;
  evaluator_id: number;
  role_type: "student" | "instructor";
  period_start: string;
  period_end: string;
  overall_rating: number;
  technical_skills_rating: number;
  non_technical_skills_rating: number;
  remarks: string | null;
  status: "draft" | "submitted" | "archived";
  created_at: string;
  updated_at: string;
};

export type EprSummary = {
  personId: number;
  roleType: "student" | "instructor";
  averageOverallRating: number;
  averageTechnicalRating: number;
  averageNonTechnicalRating: number;
  eprCount: number;
  lastThreePeriods: Array<{
    periodStart: string;
    periodEnd: string;
    overallRating: number;
    status: string;
  }>;
};

