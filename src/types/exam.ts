export interface Exam {
  id: string;
  class_number: number;
  is_open: boolean;
  created_at: string;
}

export interface TestCase {
  input: string;
  expected: string;
}

export interface GradingCase {
  input?: string;
  expected: string;
}

export interface Problem {
  id: string;
  exam_id: string;
  type: "problem_solving" | "bug_fix";
  title: string;
  description: string; // HTML string
  initial_code: string;
  test_cases: TestCase[];
  order_index: number;
  grading_cases?: GradingCase[];
}

export interface ExamCode {
  id: string;
  exam_id: string;
  exam_code: string;
  personal_code: string;
  is_used: boolean;
}

export interface Submission {
  id: string;
  exam_id: string;
  personal_code: string;
  problem_id: string;
  code: string;
  score: number | null;
  is_score_public: boolean;
  submitted_at: string;
}

export interface SecurityLog {
  id: string;
  personal_code: string;
  event_type: "fullscreen_exit" | "tab_switch";
  occurred_at: string;
}

export interface ValidateResult {
  valid: boolean;
  examId: string;
  error?: "INVALID_CODE" | "EXAM_CLOSED" | "ALREADY_USED" | "ALREADY_SUBMITTED";
}
