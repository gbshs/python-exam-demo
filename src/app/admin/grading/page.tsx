"use client";

import { useEffect, useState, useCallback } from "react";

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    loadPyodide?: (config: { indexURL: string }) => Promise<any>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    _pyodide?: any;
  }
}
import AdminShell from "@/components/AdminShell";
import {
  fetchSubmissions,
  fetchAllProblems,
  fetchAllExamCodes,
  fetchAllExams,
  updateSubmissionScore,
  updateSubmissionScorePublic,
  deleteStudentSubmissions,
} from "@/lib/services";
import type { Submission, Problem, Exam } from "@/types/exam";

export default function GradingPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [examClassMap, setExamClassMap] = useState<Record<string, number>>({});
  const [studentNumberMap, setStudentNumberMap] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<Submission | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [pendingScores, setPendingScores] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"time" | "code" | "student">("time");
  const [autoGrading, setAutoGrading] = useState(false);
  const [autoGradeProgress, setAutoGradeProgress] = useState({ current: 0, total: 0 });
  const [reGradingIds, setReGradingIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<"exam" | "practice">("exam");
  const [activeClass, setActiveClass] = useState<number>(1);
  const [runResults, setRunResults] = useState<Record<string, { stdout: string; hasError: boolean; errorMsg: string }>>({});
  const [runningSubId, setRunningSubId] = useState<string | null>(null);
  const [showInputModal, setShowInputModal] = useState(false);
  const [pendingRun, setPendingRun] = useState<{ subId: string; code: string } | null>(null);
  const [localInput, setLocalInput] = useState("");
  const [checkedStudents, setCheckedStudents] = useState<Set<string>>(new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [probs, allCodes, exams] = await Promise.all([
      fetchAllProblems(),
      fetchAllExamCodes(),
      fetchAllExams(),
    ]);
    setProblems(probs);

    const classMap: Record<string, number> = {};
    for (const exam of exams) classMap[exam.id] = exam.class_number;
    setExamClassMap(classMap);

    const numMap: Record<string, number> = {};
    const byExam = new Map<string, string[]>();
    for (const ec of allCodes) {
      const list = byExam.get(ec.exam_id) ?? [];
      list.push(ec.personal_code);
      byExam.set(ec.exam_id, list);
    }
    for (const codes of byExam.values()) {
      codes.forEach((code, i) => { numMap[code] = i + 1; });
    }
    setStudentNumberMap(numMap);

    const targetClass = activeTab === "practice" ? 0 : activeClass;
    const targetExam = (exams as Exam[]).find((e) => e.class_number === targetClass);
    const subs = await fetchSubmissions(targetExam?.id);
    setSubmissions(subs);

    setLoading(false);
  }, [activeTab, activeClass]);

  useEffect(() => { load(); }, [load]);

  // 탭/반·뷰모드 변경 시 선택 초기화
  useEffect(() => {
    setSelected(null);
    setSelectedStudent(null);
    setFilter("");
    setCheckedStudents(new Set());
  }, [activeTab, activeClass, viewMode]);

  const problemMap = Object.fromEntries(problems.map((p) => [p.id, p]));

  // 현재 탭+반에 해당하는 제출만
  const viewSubmissions = submissions.filter((s) => {
    const cn = examClassMap[s.exam_id];
    if (activeTab === "practice") return cn === 0;
    return cn === activeClass;
  });

  const filtered = (filter
    ? viewSubmissions.filter((s) =>
        s.personal_code.toLowerCase().includes(filter.toLowerCase())
      )
    : viewSubmissions
  ).slice().sort((a, b) => {
    if (viewMode === "code") {
      return a.personal_code.localeCompare(b.personal_code) ||
        (problemMap[a.problem_id]?.order_index ?? 0) - (problemMap[b.problem_id]?.order_index ?? 0);
    }
    return new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime();
  });

  const studentGroups = (() => {
    const base = filter
      ? viewSubmissions.filter((s) =>
          s.personal_code.toLowerCase().includes(filter.toLowerCase())
        )
      : viewSubmissions;

    const groups = new Map<string, Submission[]>();
    for (const sub of base) {
      const existing = groups.get(sub.personal_code) ?? [];
      existing.push(sub);
      groups.set(sub.personal_code, existing);
    }

    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([code, subs]) => ({
        code,
        subs: subs.slice().sort(
          (a, b) =>
            (problemMap[a.problem_id]?.order_index ?? 0) -
            (problemMap[b.problem_id]?.order_index ?? 0)
        ),
        gradedCount: subs.filter((s) => s.score !== null && s.score !== undefined).length,
        totalScore: subs.reduce((sum, s) => sum + (s.score ?? 0), 0),
      }));
  })();

  const selectedStudentSubs =
    selectedStudent
      ? (studentGroups.find((g) => g.code === selectedStudent)?.subs ?? [])
      : [];

  const handleScoreChange = (id: string, val: string) => {
    setPendingScores((prev) => ({ ...prev, [id]: val }));
  };

  const handleScoreSave = async (sub: Submission) => {
    const raw = pendingScores[sub.id];
    const score = raw === "" || raw === undefined ? null : parseInt(raw, 10);
    if (raw !== undefined && raw !== "" && isNaN(score!)) return;

    setSaving((prev) => new Set(prev).add(sub.id));
    await updateSubmissionScore(sub.id, score);
    setSaving((prev) => {
      const next = new Set(prev);
      next.delete(sub.id);
      return next;
    });
    setSubmissions((prev) =>
      prev.map((s) => (s.id === sub.id ? { ...s, score: score ?? null } : s))
    );
    setPendingScores((prev) => {
      const next = { ...prev };
      delete next[sub.id];
      return next;
    });
    if (selected?.id === sub.id) setSelected((s) => s ? { ...s, score: score ?? null } : s);
  };

  const handleTogglePublic = async (sub: Submission) => {
    const next = !sub.is_score_public;
    setSaving((prev) => new Set(prev).add(sub.id));
    await updateSubmissionScorePublic(sub.id, next);
    setSaving((prev) => {
      const ns = new Set(prev);
      ns.delete(sub.id);
      return ns;
    });
    setSubmissions((prev) =>
      prev.map((s) => (s.id === sub.id ? { ...s, is_score_public: next } : s))
    );
    if (selected?.id === sub.id) setSelected((s) => s ? { ...s, is_score_public: next } : s);
  };

  // ── Pyodide 로드 헬퍼 ─────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ensurePy = async (): Promise<any> => {
    const PYODIDE_CDN = "https://cdn.jsdelivr.net/pyodide/v0.27.4/full/";
    if (!window._pyodide) {
      if (!window.loadPyodide) {
        await new Promise<void>((resolve, reject) => {
          const existing = document.querySelector(`script[src*="pyodide.js"]`);
          if (existing) { resolve(); return; }
          const s = document.createElement("script");
          s.src = `${PYODIDE_CDN}pyodide.js`;
          s.onload = () => resolve();
          s.onerror = () => reject(new Error("Pyodide 로드 실패"));
          document.head.appendChild(s);
        });
      }
      window._pyodide = await window.loadPyodide!({ indexURL: PYODIDE_CDN });
    }
    return window._pyodide;
  };

  // ── 코드 1회 실행 ─────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const runOne = async (py: any, code: string, stdin: string): Promise<{ stdout: string; hasError: boolean }> => {
    const runnerCode = `
import sys, json
from io import StringIO
_out = StringIO()
_in  = StringIO(${JSON.stringify(stdin)})
_old_out, _old_in = sys.stdout, sys.stdin
sys.stdout, sys.stdin = _out, _in
try:
    exec(${JSON.stringify(code)}, {})
    _r = json.dumps({"stdout": _out.getvalue(), "hasError": False})
except EOFError:
    _r = json.dumps({"stdout": _out.getvalue(), "hasError": False})
except Exception:
    _r = json.dumps({"stdout": _out.getvalue(), "hasError": True})
finally:
    sys.stdout, sys.stdin = _old_out, _old_in
_r
`;
    const run = py.runPythonAsync(runnerCode).then((raw: string) => JSON.parse(raw));
    const timeout = new Promise<{ stdout: string; hasError: boolean }>(
      (res) => setTimeout(() => {
        window._pyodide = null; // 타임아웃 시 인스턴스 폐기 — 다음 채점은 새 인스턴스 사용
        res({ stdout: "", hasError: true });
      }, 30000)
    );
    return Promise.race([run, timeout]);
  };

  // ── 제출 1건 채점 (점수 반환) ─────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const gradeOne = async (py: any, sub: Submission): Promise<number> => {
    const cases = problemMap[sub.problem_id]?.grading_cases;
    try {
      if (cases && cases.length > 0) {
        for (const gc of cases) {
          const result = await runOne(py, sub.code || "", gc.input ?? "");
          if (result.hasError || result.stdout.trim() !== gc.expected.trim()) return 0;
        }
        return 1;
      } else {
        const result = await runOne(py, sub.code || "", "");
        return result.hasError ? 0 : 1;
      }
    } catch {
      return 0;
    }
  };

  // ── 일괄 채점 (자동채점 / 전체 재채점 공통) ───────────────
  const runBulkGrading = async (subs: Submission[]) => {
    if (subs.length === 0) return;
    setAutoGrading(true);
    setAutoGradeProgress({ current: 0, total: subs.length });
    try {
      let py = await ensurePy();
      for (let i = 0; i < subs.length; i++) {
        setAutoGradeProgress({ current: i + 1, total: subs.length });
        // 30건마다 예방적 인스턴스 교체 (누적 오염 방지)
        if (i > 0 && i % 30 === 0) {
          window._pyodide = null;
          py = await ensurePy();
        }
        try {
          const score = await gradeOne(py, subs[i]);
          await updateSubmissionScore(subs[i].id, score);
          setSubmissions((prev) => prev.map((s) => s.id === subs[i].id ? { ...s, score } : s));
        } catch {
          // 에러 시 인스턴스 교체 후 0점 처리하고 다음으로 계속
          window._pyodide = null;
          py = await ensurePy();
          await updateSubmissionScore(subs[i].id, 0).catch(() => {});
        }
        // 이벤트 루프에 제어권 양보 (브라우저 멈춤 방지)
        await new Promise(r => setTimeout(r, 0));
      }
    } finally {
      setAutoGrading(false);
    }
  };

  const autoGrade = () =>
    runBulkGrading(viewSubmissions.filter((s) => s.score === null || s.score === undefined));

  const reGradeAll = () => runBulkGrading(viewSubmissions);

  // ── 개별 재채점 ───────────────────────────────────────────
  const reGradeSingle = async (sub: Submission) => {
    setReGradingIds((prev) => new Set(prev).add(sub.id));
    const py = await ensurePy();
    const score = await gradeOne(py, sub);
    await updateSubmissionScore(sub.id, score);
    setSubmissions((prev) => prev.map((s) => s.id === sub.id ? { ...s, score } : s));
    if (selected?.id === sub.id) setSelected((s) => s ? { ...s, score } : s);
    setReGradingIds((prev) => { const n = new Set(prev); n.delete(sub.id); return n; });
  };

  const executeCode = async (subId: string, code: string, stdin: string) => {
    setRunningSubId(subId);
    const PYODIDE_CDN = "https://cdn.jsdelivr.net/pyodide/v0.27.4/full/";
    if (!window._pyodide) {
      if (!window.loadPyodide) {
        await new Promise<void>((resolve, reject) => {
          const existing = document.querySelector(`script[src*="pyodide.js"]`);
          if (existing) { resolve(); return; }
          const s = document.createElement("script");
          s.src = `${PYODIDE_CDN}pyodide.js`;
          s.onload = () => resolve();
          s.onerror = () => reject(new Error("Pyodide 로드 실패"));
          document.head.appendChild(s);
        });
      }
      window._pyodide = await window.loadPyodide!({ indexURL: PYODIDE_CDN });
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const py = window._pyodide as any;
    try {
      const runnerCode = `
import sys, json, traceback
from io import StringIO
_out = StringIO()
_in  = StringIO(${JSON.stringify(stdin)})
_old_out, _old_in = sys.stdout, sys.stdin
sys.stdout, sys.stdin = _out, _in
try:
    exec(${JSON.stringify(code || "")}, {})
    _r = json.dumps({"stdout": _out.getvalue(), "hasError": False, "errorMsg": ""})
except Exception as _e:
    _r = json.dumps({"stdout": _out.getvalue(), "hasError": True, "errorMsg": traceback.format_exc()})
finally:
    sys.stdout, sys.stdin = _old_out, _old_in
_r
`;
      const run = py.runPythonAsync(runnerCode).then((raw: string) => JSON.parse(raw));
      const timeout = new Promise<{ stdout: string; hasError: boolean; errorMsg: string }>(
        (res) => setTimeout(() => res({ stdout: "", hasError: true, errorMsg: "실행 시간 초과 (30초)" }), 30000)
      );
      const result = await Promise.race([run, timeout]);
      setRunResults((prev) => ({ ...prev, [subId]: result }));
    } catch (e) {
      setRunResults((prev) => ({
        ...prev,
        [subId]: { stdout: "", hasError: true, errorMsg: String(e) },
      }));
    } finally {
      setRunningSubId(null);
    }
  };

  const handleRunClick = (sub: Submission) => {
    if (sub.code?.includes("input(")) {
      setLocalInput("");
      setPendingRun({ subId: sub.id, code: sub.code });
      setShowInputModal(true);
    } else {
      executeCode(sub.id, sub.code || "", "");
    }
  };

  const currentScore = (sub: Submission) =>
    sub.id in pendingScores ? pendingScores[sub.id] : (sub.score?.toString() ?? "");

  const toggleCheck = useCallback((code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCheckedStudents((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }, []);

  const toggleCheckAll = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setCheckedStudents((prev) =>
      prev.size === studentGroups.length
        ? new Set()
        : new Set(studentGroups.map((g) => g.code))
    );
  }, [studentGroups]);

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    await Promise.all(
      Array.from(checkedStudents).map((code) => {
        const sub = viewSubmissions.find((s) => s.personal_code === code);
        if (!sub) return Promise.resolve();
        return deleteStudentSubmissions(sub.exam_id, code);
      })
    );
    setCheckedStudents(new Set());
    setShowDeleteConfirm(false);
    setIsDeleting(false);
    await load();
  };

  const downloadCSV = () => {
    // 지금 보고 있는 반의 문제만 열로 만든다
    const viewClass = activeTab === "practice" ? 0 : activeClass;
    const sortedProblems = problems.filter((p) => examClassMap[p.exam_id] === viewClass).sort(
      (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
    );

    const groups = new Map<string, Submission[]>();
    for (const sub of viewSubmissions) {
      const existing = groups.get(sub.personal_code) ?? [];
      existing.push(sub);
      groups.set(sub.personal_code, existing);
    }

    const header = ["번호", "개인코드", ...sortedProblems.map((p) => p.title), "총점"];
    const dataRows = Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([code, subs]) => {
        const scoreMap = Object.fromEntries(subs.map((s) => [s.problem_id, s.score]));
        const scores = sortedProblems.map((p) =>
          scoreMap[p.id] !== null && scoreMap[p.id] !== undefined
            ? String(scoreMap[p.id])
            : ""
        );
        const total = sortedProblems.reduce(
          (sum, p) => sum + (scoreMap[p.id] ?? 0),
          0
        );
        const num = studentNumberMap[code] !== undefined ? String(studentNumberMap[code]) : "";
        return [num, code, ...scores, String(total)];
      });

    const csv = [header, ...dataRows]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");

    const tabLabel = activeTab === "practice" ? "연습" : `${activeClass}반`;
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `채점결과_${tabLabel}_${new Date().toLocaleDateString("ko-KR").replace(/\. /g, "-").replace(".", "")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell activePage="grading">
      {/* 연습용 / 시험용 탭 */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center gap-1 bg-surface-container-lowest rounded-xl p-1 shadow-sm">
          <button
            onClick={() => setActiveTab("exam")}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
              activeTab === "exam"
                ? "bg-primary text-on-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            시험용
          </button>
          <button
            onClick={() => setActiveTab("practice")}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
              activeTab === "practice"
                ? "bg-primary text-on-primary shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            연습용
          </button>
        </div>

        {activeTab === "exam" && (
          <div className="flex items-center gap-1 bg-surface-container-lowest rounded-xl p-1 shadow-sm">
            {[1, 2, 3, 4, 5].map((cn) => (
              <button
                key={cn}
                onClick={() => setActiveClass(cn)}
                className={`px-3 py-2 rounded-lg text-sm font-bold transition-colors ${
                  activeClass === cn
                    ? "bg-secondary text-on-secondary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {cn}반
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: 제출 목록 */}
        <section className="lg:col-span-2 bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-outline-variant/15 flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold flex items-center gap-2 flex-shrink-0">
              <span className="material-symbols-outlined text-primary">fact_check</span>
              {activeTab === "practice" ? "연습 제출 현황" : `${activeClass}반 제출 현황`}
            </h2>
            <div className="relative flex-1 max-w-xs">
              <span className="absolute inset-y-0 left-3 flex items-center text-outline">
                <span className="material-symbols-outlined text-[18px]">search</span>
              </span>
              <input
                className="w-full pl-9 pr-3 py-2 bg-surface-container-low rounded-full text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="개인 코드 검색..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-1 text-xs bg-surface-container-low rounded-full p-1">
              <button
                onClick={() => setViewMode("time")}
                className={`px-3 py-1 rounded-full font-bold transition-colors ${viewMode === "time" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"}`}
              >시간순</button>
              <button
                onClick={() => setViewMode("code")}
                className={`px-3 py-1 rounded-full font-bold transition-colors ${viewMode === "code" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"}`}
              >코드순</button>
              <button
                onClick={() => setViewMode("student")}
                className={`px-3 py-1 rounded-full font-bold transition-colors ${viewMode === "student" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"}`}
              >학생별</button>
            </div>
            <button
              onClick={load}
              className="p-2 text-on-surface-variant hover:text-primary transition-colors flex-shrink-0"
              title="새로고침"
            >
              <span className="material-symbols-outlined text-base">refresh</span>
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20 text-on-surface-variant text-sm gap-2">
              <span className="material-symbols-outlined animate-spin">progress_activity</span>
              불러오는 중...
            </div>
          ) : viewMode === "student" ? (
            studentGroups.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant text-sm gap-2">
                <span className="material-symbols-outlined text-3xl opacity-30">inbox</span>
                제출된 코드가 없습니다.
              </div>
            ) : (
              <div className="overflow-y-auto flex-1 divide-y divide-outline-variant/10">
                {/* 전체선택 헤더 */}
                <div className="px-6 py-2 bg-surface-container-low flex items-center gap-3 sticky top-0 z-10">
                  <input
                    type="checkbox"
                    checked={checkedStudents.size === studentGroups.length && studentGroups.length > 0}
                    ref={(el) => { if (el) el.indeterminate = checkedStudents.size > 0 && checkedStudents.size < studentGroups.length; }}
                    onClick={toggleCheckAll}
                    onChange={() => {}}
                    className="w-4 h-4 rounded cursor-pointer accent-primary flex-shrink-0"
                  />
                  <span className="text-[11px] font-bold text-on-surface-variant">
                    {checkedStudents.size > 0 ? `${checkedStudents.size}명 선택됨` : "전체 선택"}
                  </span>
                </div>
                {studentGroups.map(({ code, subs, gradedCount, totalScore }) => {
                  const isSelected = selectedStudent === code;
                  const allGraded = gradedCount === subs.length;
                  return (
                    <div
                      key={code}
                      onClick={() => { setSelectedStudent(code); setSelected(null); }}
                      className={`px-6 py-4 cursor-pointer transition-colors ${
                        isSelected ? "bg-primary/5" : "hover:bg-slate-50/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checkedStudents.has(code)}
                            onClick={(e) => toggleCheck(code, e)}
                            onChange={() => {}}
                            className="w-4 h-4 rounded cursor-pointer accent-primary flex-shrink-0"
                          />
                          {studentNumberMap[code] !== undefined && (
                            <span className="text-[10px] w-6 h-6 flex items-center justify-center rounded-full bg-surface-container font-bold text-on-surface-variant flex-shrink-0">
                              {studentNumberMap[code]}
                            </span>
                          )}
                          <span className="font-mono font-bold text-sm">{code}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            allGraded
                              ? "bg-green-100 text-green-700"
                              : "bg-amber-100 text-amber-700"
                          }`}>
                            {gradedCount}/{subs.length} 채점
                          </span>
                        </div>
                        <div className="flex items-center gap-4">
                          {allGraded && (
                            <span className="text-sm font-extrabold text-primary">
                              {totalScore}점
                            </span>
                          )}
                          <span className="text-xs text-on-surface-variant">
                            {subs.length}문제
                          </span>
                          <span className={`material-symbols-outlined text-sm text-on-surface-variant transition-transform ${isSelected ? "rotate-90" : ""}`}>
                            chevron_right
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {subs.map((sub) => {
                          const prob = problemMap[sub.problem_id];
                          const hasScore = sub.score !== null && sub.score !== undefined;
                          return (
                            <span
                              key={sub.id}
                              className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                                hasScore
                                  ? "bg-primary/10 text-primary font-bold"
                                  : "bg-surface-container text-on-surface-variant"
                              }`}
                            >
                              {prob?.title ? prob.title.slice(0, 10) : "문제"}{hasScore ? ` · ${sub.score}점` : " · —"}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant text-sm gap-2">
                <span className="material-symbols-outlined text-3xl opacity-30">inbox</span>
                제출된 코드가 없습니다.
              </div>
            ) : (
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left">
                  <thead className="bg-surface-container-low text-[11px] uppercase tracking-wider font-bold text-on-surface-variant sticky top-0">
                    <tr>
                      <th className="px-4 py-3">개인 코드</th>
                      <th className="px-4 py-3">문제</th>
                      <th className="px-4 py-3">제출 시각</th>
                      <th className="px-4 py-3 w-32">점수</th>
                      <th className="px-4 py-3 w-16 text-center">공개</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filtered.map((sub) => {
                      const prob = problemMap[sub.problem_id];
                      const isSaving = saving.has(sub.id);
                      const isSelected = selected?.id === sub.id;
                      return (
                        <tr
                          key={sub.id}
                          onClick={() => setSelected(sub)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? "bg-primary/5" : "hover:bg-slate-50/50"
                          }`}
                        >
                          <td className="px-4 py-3 font-mono text-sm font-bold">
                            <div className="flex items-center gap-2">
                              {studentNumberMap[sub.personal_code] !== undefined && (
                                <span className="text-[10px] w-5 h-5 flex items-center justify-center rounded-full bg-surface-container font-bold text-on-surface-variant flex-shrink-0">
                                  {studentNumberMap[sub.personal_code]}
                                </span>
                              )}
                              {sub.personal_code}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-xs text-on-surface-variant">
                              {prob?.title ?? sub.problem_id.slice(0, 8) + "..."}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-on-surface-variant font-mono">
                            {new Date(sub.submitted_at).toLocaleTimeString("ko-KR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={currentScore(sub)}
                                onChange={(e) => handleScoreChange(sub.id, e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleScoreSave(sub)}
                                className="w-14 px-2 py-1 bg-surface-container-low rounded-lg text-xs font-mono text-center focus:outline-none focus:ring-2 focus:ring-primary/30"
                                placeholder="—"
                              />
                              {sub.id in pendingScores && (
                                <button
                                  onClick={() => handleScoreSave(sub)}
                                  disabled={isSaving}
                                  className="text-primary hover:opacity-70 disabled:opacity-30"
                                >
                                  <span className="material-symbols-outlined text-sm">
                                    {isSaving ? "progress_activity" : "check"}
                                  </span>
                                </button>
                              )}
                            </div>
                          </td>
                          <td
                            className="px-4 py-3 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => handleTogglePublic(sub)}
                              disabled={isSaving}
                              className={`w-8 h-5 rounded-full transition-all relative ${
                                sub.is_score_public ? "bg-primary" : "bg-surface-dim"
                              } disabled:opacity-50`}
                              title={sub.is_score_public ? "공개 중 (클릭하면 숨김)" : "숨김 (클릭하면 공개)"}
                            >
                              <span
                                className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${
                                  sub.is_score_public ? "left-3.5" : "left-0.5"
                                }`}
                              />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}

          <div className="p-4 bg-slate-50/50 border-t border-outline-variant/10 text-xs text-on-surface-variant flex items-center justify-between gap-3">
            {autoGrading ? (
              <span className="flex items-center gap-1.5 text-primary font-bold">
                <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                자동 채점 중... {autoGradeProgress.current}/{autoGradeProgress.total}
              </span>
            ) : viewMode === "student" ? (
              <>
                <span>총 {studentGroups.length}명</span>
                <span>
                  전원 채점:{" "}
                  {studentGroups.filter((g) => g.gradedCount === g.subs.length).length}명
                </span>
              </>
            ) : (
              <>
                <span>총 {filtered.length}건</span>
                <span>
                  채점 완료:{" "}
                  {filtered.filter((s) => s.score !== null && s.score !== undefined).length}건
                </span>
              </>
            )}
            <div className="flex items-center gap-2 ml-auto">
              {viewMode === "student" && checkedStudents.size > 0 && (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-red-50 hover:bg-red-100 rounded-full font-bold text-red-600 transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">delete</span>
                  {checkedStudents.size}명 삭제
                </button>
              )}
              <button
                onClick={autoGrade}
                disabled={autoGrading || viewSubmissions.filter(s => s.score === null || s.score === undefined).length === 0}
                className="flex items-center gap-1 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container rounded-full font-bold text-on-surface-variant hover:text-primary transition-colors disabled:opacity-30"
                title="미채점만 자동 채점"
              >
                <span className="material-symbols-outlined text-sm">smart_toy</span>
                자동 채점
              </button>
              <button
                onClick={reGradeAll}
                disabled={autoGrading || viewSubmissions.length === 0}
                className="flex items-center gap-1 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container rounded-full font-bold text-on-surface-variant hover:text-amber-600 transition-colors disabled:opacity-30"
                title="채점 완료 포함 전체 재채점"
              >
                <span className="material-symbols-outlined text-sm">replay</span>
                전체 재채점
              </button>
              <button
                onClick={downloadCSV}
                disabled={viewSubmissions.length === 0}
                className="flex items-center gap-1 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container rounded-full font-bold text-on-surface-variant hover:text-primary transition-colors disabled:opacity-30"
                title="CSV 다운로드"
              >
                <span className="material-symbols-outlined text-sm">download</span>
                CSV
              </button>
            </div>
          </div>
        </section>

        {/* Right: 코드 뷰어 */}
        <section className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-outline-variant/15">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">code</span>
              {viewMode === "student" && selectedStudent ? (
                <span className="font-mono">{selectedStudent}</span>
              ) : (
                "코드 보기"
              )}
            </h2>
          </div>

          {viewMode === "student" ? (
            !selectedStudent ? (
              <div className="flex flex-col items-center justify-center flex-1 py-16 text-on-surface-variant text-sm gap-2">
                <span className="material-symbols-outlined text-3xl opacity-30">person_search</span>
                왼쪽에서 학생을 선택하세요
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto divide-y divide-outline-variant/10">
                {selectedStudentSubs.map((sub) => {
                  const prob = problemMap[sub.problem_id];
                  const isSaving = saving.has(sub.id);
                  return (
                    <div key={sub.id} className="p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-on-surface">
                            {prob?.title ?? "알 수 없는 문제"}
                          </p>
                          <p className="text-[10px] text-on-surface-variant font-mono">
                            {new Date(sub.submitted_at).toLocaleString("ko-KR")}
                          </p>
                        </div>
                        {sub.score !== null && sub.score !== undefined && (
                          <span className="text-lg font-extrabold text-primary">
                            {sub.score}
                            <span className="text-xs font-normal text-on-surface-variant">/100</span>
                          </span>
                        )}
                      </div>

                      <pre className="bg-surface-container p-3 rounded-xl text-[10px] font-mono overflow-x-auto whitespace-pre leading-relaxed text-on-surface max-h-48">
                        {sub.code || "(코드 없음)"}
                      </pre>

                      <button
                        onClick={() => handleRunClick(sub)}
                        disabled={runningSubId === sub.id}
                        className="flex items-center gap-1 px-3 py-1 bg-surface-container-low hover:bg-surface-container rounded-full text-[11px] font-bold text-on-surface-variant hover:text-primary transition-colors disabled:opacity-50 self-start"
                      >
                        {runningSubId === sub.id ? (
                          <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                        ) : (
                          <span className="material-symbols-outlined text-sm">play_arrow</span>
                        )}
                        실행
                      </button>

                      {runResults[sub.id] && (
                        <div className={`rounded-xl p-3 text-[10px] font-mono whitespace-pre-wrap break-all leading-relaxed ${
                          runResults[sub.id].hasError
                            ? "bg-red-50 text-red-700"
                            : "bg-green-50 text-green-800"
                        }`}>
                          {runResults[sub.id].hasError
                            ? runResults[sub.id].errorMsg
                            : runResults[sub.id].stdout || "(출력 없음)"}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={currentScore(sub)}
                          onChange={(e) => handleScoreChange(sub.id, e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleScoreSave(sub)}
                          className="w-16 px-2 py-1.5 bg-surface-container-low rounded-lg text-xs font-mono text-center focus:outline-none focus:ring-2 focus:ring-primary/30"
                          placeholder="—"
                        />
                        <button
                          onClick={() => handleScoreSave(sub)}
                          disabled={isSaving || !(sub.id in pendingScores)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-primary text-on-primary rounded-lg text-xs font-bold hover:opacity-90 active:scale-95 transition-all disabled:opacity-40"
                        >
                          {isSaving ? (
                            <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                          ) : (
                            <span className="material-symbols-outlined text-sm">save</span>
                          )}
                          저장
                        </button>
                        <button
                          onClick={() => reGradeSingle(sub)}
                          disabled={reGradingIds.has(sub.id) || autoGrading}
                          className="flex items-center gap-1 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container rounded-lg text-xs font-bold text-on-surface-variant hover:text-amber-600 transition-colors disabled:opacity-40"
                          title="이 문제만 재채점"
                        >
                          {reGradingIds.has(sub.id) ? (
                            <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                          ) : (
                            <span className="material-symbols-outlined text-sm">replay</span>
                          )}
                          재채점
                        </button>
                        <div className="flex-1" />
                        <button
                          onClick={() => handleTogglePublic(sub)}
                          disabled={isSaving}
                          className={`w-10 h-5 rounded-full transition-all relative flex-shrink-0 ${
                            sub.is_score_public ? "bg-primary" : "bg-surface-dim"
                          } disabled:opacity-50`}
                          title={sub.is_score_public ? "공개 중" : "숨김"}
                        >
                          <span
                            className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${
                              sub.is_score_public ? "left-5" : "left-0.5"
                            }`}
                          />
                        </button>
                        <span className="text-[10px] text-on-surface-variant">
                          {sub.is_score_public ? "공개" : "숨김"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : !selected ? (
            <div className="flex flex-col items-center justify-center flex-1 py-16 text-on-surface-variant text-sm gap-2">
              <span className="material-symbols-outlined text-3xl opacity-30">touch_app</span>
              왼쪽 목록에서 제출을 선택하세요
            </div>
          ) : (
            <div className="p-6 space-y-5 flex-1 overflow-y-auto">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-widest text-outline font-bold w-16">코드</span>
                  <span className="font-mono font-bold text-sm">{selected.personal_code}</span>
                  {studentNumberMap[selected.personal_code] !== undefined && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant font-bold">
                      {studentNumberMap[selected.personal_code]}번
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-widest text-outline font-bold w-16">문제</span>
                  <span className="text-sm text-on-surface-variant">
                    {problemMap[selected.problem_id]?.title ?? "알 수 없는 문제"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-widest text-outline font-bold w-16">제출</span>
                  <span className="text-xs text-on-surface-variant font-mono">
                    {new Date(selected.submitted_at).toLocaleString("ko-KR")}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-widest text-outline font-bold mb-2">
                  제출 코드
                </p>
                <pre className="bg-surface-container p-4 rounded-xl text-xs font-mono overflow-x-auto whitespace-pre leading-relaxed text-on-surface">
                  {selected.code || "(코드 없음)"}
                </pre>
                <button
                  onClick={() => handleRunClick(selected)}
                  disabled={runningSubId === selected.id}
                  className="mt-2 flex items-center gap-1 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container rounded-full text-xs font-bold text-on-surface-variant hover:text-primary transition-colors disabled:opacity-50"
                >
                  {runningSubId === selected.id ? (
                    <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                  ) : (
                    <span className="material-symbols-outlined text-sm">play_arrow</span>
                  )}
                  실행
                </button>
                {runResults[selected.id] && (
                  <div className={`mt-2 rounded-xl p-3 text-xs font-mono whitespace-pre-wrap break-all leading-relaxed ${
                    runResults[selected.id].hasError
                      ? "bg-red-50 text-red-700"
                      : "bg-green-50 text-green-800"
                  }`}>
                    {runResults[selected.id].hasError
                      ? runResults[selected.id].errorMsg
                      : runResults[selected.id].stdout || "(출력 없음)"}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-outline-variant/10 space-y-4">
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-outline font-bold block mb-2">
                    점수 입력 (0 ~ 100)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={currentScore(selected)}
                      onChange={(e) => handleScoreChange(selected.id, e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleScoreSave(selected)}
                      className="w-24 px-4 py-3 bg-surface-container-low rounded-xl text-sm font-mono text-center focus:outline-none focus:ring-2 focus:ring-primary/30"
                      placeholder="—"
                    />
                    <button
                      onClick={() => handleScoreSave(selected)}
                      disabled={saving.has(selected.id) || !(selected.id in pendingScores)}
                      className="flex items-center gap-1 px-4 py-3 bg-primary text-on-primary rounded-xl text-xs font-bold hover:opacity-90 active:scale-95 transition-all disabled:opacity-40"
                    >
                      {saving.has(selected.id) ? (
                        <span className="material-symbols-outlined animate-spin text-sm">
                          progress_activity
                        </span>
                      ) : (
                        <span className="material-symbols-outlined text-sm">save</span>
                      )}
                      저장
                    </button>
                    <button
                      onClick={() => reGradeSingle(selected)}
                      disabled={reGradingIds.has(selected.id) || autoGrading}
                      className="flex items-center gap-1 px-4 py-3 bg-surface-container-low hover:bg-surface-container rounded-xl text-xs font-bold text-on-surface-variant hover:text-amber-600 transition-colors disabled:opacity-40"
                      title="이 제출만 재채점"
                    >
                      {reGradingIds.has(selected.id) ? (
                        <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                      ) : (
                        <span className="material-symbols-outlined text-sm">replay</span>
                      )}
                      재채점
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-outline font-bold">
                      점수 공개
                    </p>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {selected.is_score_public ? "학생에게 공개 중" : "학생에게 숨김 상태"}
                    </p>
                  </div>
                  <button
                    onClick={() => handleTogglePublic(selected)}
                    disabled={saving.has(selected.id)}
                    className={`w-12 h-6 rounded-full transition-all relative ${
                      selected.is_score_public ? "bg-primary" : "bg-surface-dim"
                    } disabled:opacity-50`}
                  >
                    <span
                      className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${
                        selected.is_score_public ? "left-7" : "left-1"
                      }`}
                    />
                  </button>
                </div>

                {selected.score !== null && selected.score !== undefined && (
                  <div className="flex items-center justify-between px-4 py-3 bg-surface-container rounded-xl">
                    <span className="text-xs text-on-surface-variant font-medium">확정 점수</span>
                    <span className="text-lg font-extrabold text-primary">
                      {selected.score}
                      <span className="text-xs text-on-surface-variant font-normal">/100</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
      {/* 삭제 확인 팝업 */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full mx-4 text-center">
            <span className="material-symbols-outlined text-4xl text-red-500 mb-4 block">warning</span>
            <p className="text-base font-bold text-on-surface mb-1">정말 삭제하시겠습니까?</p>
            <p className="text-sm text-on-surface-variant mb-2">
              선택된 <span className="font-bold text-red-600">{checkedStudents.size}명</span>의 제출 데이터가 모두 삭제됩니다.
            </p>
            <p className="text-xs text-on-surface-variant mb-6">이 작업은 되돌릴 수 없습니다.</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="px-6 py-2.5 rounded-full text-sm font-bold bg-surface-container-high text-on-surface hover:bg-surface-container-highest transition-colors disabled:opacity-50"
              >
                취소
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-6 py-2.5 rounded-full text-sm font-bold bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center gap-1"
              >
                {isDeleting ? (
                  <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                ) : (
                  <span className="material-symbols-outlined text-sm">delete</span>
                )}
                {isDeleting ? "삭제 중..." : "삭제"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 입력값 팝업 */}
      {showInputModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "white", borderRadius: "16px", padding: "24px", width: "100%", maxWidth: "420px", margin: "0 16px", boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
            <p style={{ fontWeight: "700", fontSize: "14px", color: "#1a1a1a", marginBottom: "4px" }}>입력값</p>
            <p style={{ fontSize: "12px", color: "#888", marginBottom: "12px" }}>input()에 전달할 값을 입력하세요. 여러 줄은 줄바꿈으로 구분합니다.</p>
            <textarea
              value={localInput}
              onChange={(e) => setLocalInput(e.target.value)}
              placeholder="입력값을 여기에 입력하세요"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.ctrlKey && pendingRun) {
                  setShowInputModal(false);
                  executeCode(pendingRun.subId, pendingRun.code, localInput);
                }
              }}
              style={{ width: "100%", minHeight: "80px", padding: "10px 12px", fontFamily: "monospace", fontSize: "13px", borderRadius: "8px", border: "1px solid rgba(0,0,0,0.15)", resize: "vertical", outline: "none", boxSizing: "border-box", marginBottom: "16px" }}
            />
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button
                onClick={() => { setShowInputModal(false); setPendingRun(null); }}
                style={{ padding: "8px 20px", borderRadius: "999px", fontSize: "13px", fontWeight: "600", background: "#f1f3f4", border: "none", cursor: "pointer" }}
              >
                취소
              </button>
              <button
                onClick={() => {
                  setShowInputModal(false);
                  if (pendingRun) executeCode(pendingRun.subId, pendingRun.code, localInput);
                  setPendingRun(null);
                }}
                style={{ padding: "8px 20px", borderRadius: "999px", fontSize: "13px", fontWeight: "600", background: "#0ea5e9", color: "white", border: "none", cursor: "pointer" }}
              >
                실행
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
