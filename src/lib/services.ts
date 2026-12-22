// 원본 services.ts와 함수 이름·동작을 똑같이 맞추고, Supabase 대신 브라우저 저장소를 쓴다.
import { newId, readDB, updateDB } from "./demoStore";
import { personalCode as makeDemoCode } from "./demoSeed";
import type { Exam, Problem, ExamCode, Submission, SecurityLog, ValidateResult } from "@/types/exam";

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

// ── 체험용: 바로 시작할 수 있는 코드 한 쌍 ────────────────
export async function fetchDemoEntry(): Promise<{ examCode: string; personalCode: string } | null> {
  return updateDB((db) => {
    const exam = db.exams.find((e) => e.class_number === 0);
    if (!exam) return null;
    const codes = db.exam_codes.filter((c) => c.exam_id === exam.id);
    const isSubmitted = (code: string) =>
      db.submissions.some((s) => s.exam_id === exam.id && s.personal_code === code && s.is_final);

    let free = codes.find((c) => !isSubmitted(c.personal_code));
    if (!free) {
      let n = codes.length + 1;
      while (codes.some((c) => c.personal_code === makeDemoCode(0, n))) n++;
      free = {
        id: newId(),
        exam_id: exam.id,
        exam_code: codes[0]?.exam_code ?? "PYDEMO00",
        personal_code: makeDemoCode(0, n),
        is_used: false,
      };
      db.exam_codes.push(free);
    }
    return { examCode: free.exam_code, personalCode: free.personal_code };
  });
}

// ── 코드 유효성 검증 ───────────────────────────────────────
export async function validateExamCode(
  examCode: string,
  personalCode: string
): Promise<ValidateResult> {
  const db = readDB();
  const entry = db.exam_codes.find(
    (c) => c.exam_code === examCode.toUpperCase() && c.personal_code === personalCode
  );
  if (!entry) return { valid: false, examId: "", error: "INVALID_CODE" };

  const exam = db.exams.find((e) => e.id === entry.exam_id);
  if (!exam?.is_open) return { valid: false, examId: "", error: "EXAM_CLOSED" };

  const alreadySubmitted = db.submissions.some(
    (s) => s.personal_code === personalCode && s.exam_id === entry.exam_id && s.is_final
  );
  if (alreadySubmitted) return { valid: false, examId: "", error: "ALREADY_SUBMITTED" };

  return { valid: true, examId: entry.exam_id };
}

// ── 문제 목록 불러오기 ─────────────────────────────────────
export async function fetchProblems(examId: string): Promise<Problem[]> {
  return readDB()
    .problems.filter((p) => p.exam_id === examId)
    .sort((a, b) => a.order_index - b.order_index);
}

// ── 코드 제출 ─────────────────────────────────────────────
export async function upsertCode(
  examId: string,
  personalCode: string,
  problemId: string,
  code: string,
  isFinal: boolean = false
): Promise<void> {
  updateDB((db) => {
    const submitted_at = new Date().toISOString();
    const existing = db.submissions.find(
      (s) => s.exam_id === examId && s.personal_code === personalCode && s.problem_id === problemId
    );
    if (existing) {
      Object.assign(existing, { code, is_final: isFinal, submitted_at });
    } else {
      db.submissions.push({
        id: newId(),
        exam_id: examId,
        personal_code: personalCode,
        problem_id: problemId,
        code,
        score: null,
        is_score_public: false,
        is_final: isFinal,
        submitted_at,
      });
    }
  });
}

// ── 보안 로그 저장 ────────────────────────────────────────
export async function logSecurityEvent(
  personalCode: string,
  eventType: "fullscreen_exit" | "tab_switch"
): Promise<void> {
  updateDB((db) => {
    db.security_logs.push({
      id: newId(),
      personal_code: personalCode,
      event_type: eventType,
      occurred_at: new Date().toISOString(),
    });
  });
}

// ── 관리자: 제출 현황 조회 ────────────────────────────────
export async function fetchSubmissions(examId?: string): Promise<Submission[]> {
  return readDB()
    .submissions.filter((s) => !examId || s.exam_id === examId)
    .sort((a, b) => byText(b.submitted_at, a.submitted_at));
}

// ── 관리자: 보안 로그 조회 ────────────────────────────────
export async function fetchSecurityLogs(): Promise<SecurityLog[]> {
  return readDB().security_logs.sort((a, b) => byText(b.occurred_at, a.occurred_at));
}

// ── 관리자: 시험 ON/OFF ───────────────────────────────────
export async function toggleExamOpen(examId: string, isOpen: boolean): Promise<void> {
  updateDB((db) => {
    const exam = db.exams.find((e) => e.id === examId);
    if (exam) exam.is_open = isOpen;
  });
}

// ── 관리자: 전체 시험 목록 ────────────────────────────────
export async function fetchAllExams(): Promise<Exam[]> {
  return readDB().exams.sort((a, b) => a.class_number - b.class_number);
}

// ── 관리자: 반별 시험 조회 or 생성 ───────────────────────
export async function fetchOrCreateExam(classNumber: number): Promise<Exam | null> {
  return updateDB((db) => {
    const existing = db.exams.find((e) => e.class_number === classNumber);
    if (existing) return existing;
    const exam: Exam = {
      id: newId(),
      class_number: classNumber,
      is_open: false,
      created_at: new Date().toISOString(),
    };
    db.exams.push(exam);
    return exam;
  });
}

// ── 관리자: 문제 저장 ─────────────────────────────────────
export async function saveProblem(
  problem: Omit<Problem, "id" | "created_at">
): Promise<Problem | null> {
  return updateDB((db) => {
    const saved = { ...problem, id: newId(), created_at: new Date().toISOString() };
    db.problems.push(saved);
    return saved;
  });
}

// ── 관리자: 전체 문제 조회 ────────────────────────────────
export async function fetchAllProblems(): Promise<Problem[]> {
  return readDB().problems.sort((a, b) => byText(b.created_at, a.created_at));
}

// ── 관리자: 시험별 문제 수 조회 ──────────────────────────
export async function countProblemsByExam(examId: string): Promise<number> {
  return readDB().problems.filter((p) => p.exam_id === examId).length;
}

// ── 관리자: 시험 코드 일괄 저장 ──────────────────────────
export async function saveExamCodes(
  codes: Array<Omit<ExamCode, "id" | "created_at">>
): Promise<void> {
  if (codes.length === 0) return;
  updateDB((db) => {
    db.exam_codes.push(...codes.map((c) => ({ ...c, id: newId() })));
  });
}

// ── 관리자: 전체 코드 조회 (번호 매핑용) ─────────────────
export async function fetchAllExamCodes(): Promise<ExamCode[]> {
  return readDB().exam_codes.sort(
    (a, b) => byText(a.exam_id, b.exam_id) || byText(a.personal_code, b.personal_code)
  );
}

// ── 관리자: 시험별 코드 조회 ─────────────────────────────
export async function fetchExamCodesByExam(examId: string): Promise<ExamCode[]> {
  return (await fetchAllExamCodes()).filter((c) => c.exam_id === examId);
}

// ── 관리자: 점수 입력 ─────────────────────────────────────
export async function updateSubmissionScore(id: string, score: number | null): Promise<void> {
  updateDB((db) => {
    const sub = db.submissions.find((s) => s.id === id);
    if (sub) sub.score = score;
  });
}

// ── 관리자: 점수 공개 토글 ───────────────────────────────
export async function updateSubmissionScorePublic(id: string, isPublic: boolean): Promise<void> {
  updateDB((db) => {
    const sub = db.submissions.find((s) => s.id === id);
    if (sub) sub.is_score_public = isPublic;
  });
}

// ── 관리자: 문제 수정 ─────────────────────────────────────
export async function updateProblem(
  id: string,
  problem: Partial<Omit<Problem, "id" | "created_at">>
): Promise<void> {
  updateDB((db) => {
    const target = db.problems.find((p) => p.id === id);
    if (target) Object.assign(target, problem);
  });
}

// ── 관리자: 문제 삭제 ─────────────────────────────────────
export async function deleteProblem(id: string): Promise<void> {
  updateDB((db) => {
    db.problems = db.problems.filter((p) => p.id !== id);
  });
}

// ── 관리자: 학생 제출 데이터 삭제 ────────────────────────
export async function deleteStudentSubmissions(
  examId: string,
  personalCode: string
): Promise<void> {
  updateDB((db) => {
    db.submissions = db.submissions.filter(
      (s) => !(s.exam_id === examId && s.personal_code === personalCode)
    );
  });
}
