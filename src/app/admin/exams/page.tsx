"use client";

import { useState, useEffect, useCallback } from "react";
import AdminShell from "@/components/AdminShell";
import {
  fetchOrCreateExam,
  saveProblem,
  countProblemsByExam,
  fetchAllProblems,
  updateProblem,
  deleteProblem,
} from "@/lib/services";
import type { Problem, TestCase } from "@/types/exam";

type ProblemType = "problem_solving" | "bug_fix";
type ViewMode = "list" | "create" | "edit";

interface FormState {
  title: string;
  description: string;
  initial_code: string;
  test_cases: TestCase[];
}

const CLASS_LABELS: Record<number, string> = {
  0: "연습용",
  1: "1반", 2: "2반", 3: "3반", 4: "4반", 5: "5반",
};

const EMPTY_FORM: FormState = {
  title: "",
  description: "",
  initial_code: "",
  test_cases: [{ input: "", expected: "" }],
};

export default function ExamsPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [problemType, setProblemType] = useState<ProblemType>("problem_solving");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [selectedClasses, setSelectedClasses] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  // 목록 관련
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProblem, setEditingProblem] = useState<Problem | null>(null);
  const [relatedProblemIds, setRelatedProblemIds] = useState<string[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);

  const loadProblems = useCallback(async () => {
    setLoading(true);
    const probs = await fetchAllProblems();
    setProblems(probs);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProblems();
  }, [loadProblems]);

  // title 기준 중복 제거 — 한 반 문제만 대표로 표시
  const uniqueProblems = problems.filter(
    (p, idx, arr) => arr.findIndex((q) => q.title === p.title) === idx
  );

  const updateTestCase = (idx: number, field: keyof TestCase, val: string) => {
    setForm((prev) => ({
      ...prev,
      test_cases: prev.test_cases.map((tc, i) => (i === idx ? { ...tc, [field]: val } : tc)),
    }));
  };

  const addTestCase = () => {
    setForm((prev) => ({
      ...prev,
      test_cases: [...prev.test_cases, { input: "", expected: "" }],
    }));
  };

  const removeTestCase = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      test_cases: prev.test_cases.filter((_, i) => i !== idx),
    }));
  };

  const toggleClass = (num: number) => {
    setSelectedClasses((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const handleCreate = () => {
    setEditingProblem(null);
    setForm(EMPTY_FORM);
    setSelectedClasses(new Set());
    setProblemType("problem_solving");
    setSaveMsg("");
    setViewMode("create");
  };

  const handleEdit = (problem: Problem) => {
    setEditingProblem(problem);
    setRelatedProblemIds(problems.filter((p) => p.title === problem.title).map((p) => p.id));
    setForm({
      title: problem.title,
      description: problem.description,
      initial_code: problem.initial_code ?? "",
      test_cases: problem.test_cases.length > 0 ? problem.test_cases : [{ input: "", expected: "" }],
    });
    setProblemType(problem.type as ProblemType);
    setSaveMsg("");
    setViewMode("edit");
  };

  const handleDelete = async (problem: Problem) => {
    if (!confirm(`"${problem.title}" 문제를 모든 반에서 삭제하시겠습니까?`)) return;
    setDeleting(problem.id);
    const ids = problems.filter((p) => p.title === problem.title).map((p) => p.id);
    await Promise.all(ids.map((id) => deleteProblem(id)));
    setProblems((prev) => prev.filter((p) => p.title !== problem.title));
    setDeleting(null);
  };

  const handleSave = async () => {
    if (!form.title.trim()) return;
    if (viewMode === "create" && selectedClasses.size === 0) return;
    setSaving(true);
    setSaveMsg("");

    try {
      if (viewMode === "edit" && editingProblem) {
        // 모든 반의 동일 문제 일괄 수정
        const updateData = {
          type: problemType,
          title: form.title,
          description: form.description,
          initial_code: form.initial_code,
          test_cases: form.test_cases,
        };
        await Promise.all(relatedProblemIds.map((id) => updateProblem(id, updateData)));
        setSaveMsg(`✓ 문제 수정 완료 (${relatedProblemIds.length}개 반 적용)`);
        await loadProblems();
        setTimeout(() => setViewMode("list"), 1000);
      } else {
        // 신규 생성
        let successCount = 0;
        for (const classNum of Array.from(selectedClasses).sort()) {
          const exam = await fetchOrCreateExam(classNum);
          if (!exam) continue;
          const orderIdx = (await countProblemsByExam(exam.id)) + 1;
          await saveProblem({
            exam_id: exam.id,
            type: problemType,
            title: form.title,
            description: form.description,
            initial_code: form.initial_code,
            test_cases: form.test_cases,
            order_index: orderIdx,
          });
          successCount++;
        }
        setSaveMsg(`✓ ${successCount}개 반에 저장 완료`);
        setForm(EMPTY_FORM);
        setSelectedClasses(new Set());
        await loadProblems();
        setTimeout(() => setViewMode("list"), 1000);
      }
    } catch {
      setSaveMsg("저장에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  };

  // ── 문제 목록 뷰 ──────────────────────────────────────────
  if (viewMode === "list") {
    return (
      <AdminShell activePage="exams">
        <section className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
          {/* 헤더 */}
          <div className="px-6 py-5 border-b border-outline-variant/15 flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">quiz</span>
              문제 관리
            </h2>
            <div className="flex items-center gap-3">
              <button
                onClick={loadProblems}
                className="p-2 text-on-surface-variant hover:text-primary transition-colors"
                title="새로고침"
              >
                <span className="material-symbols-outlined text-base">refresh</span>
              </button>
              <button
                onClick={handleCreate}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-primary to-primary-fixed text-on-primary rounded-full text-xs font-bold hover:opacity-90 transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-sm">add</span>
                문제 추가
              </button>
            </div>
          </div>

          {/* 목록 */}
          {loading ? (
            <div className="flex items-center justify-center py-20 text-on-surface-variant text-sm gap-2">
              <span className="material-symbols-outlined animate-spin">progress_activity</span>
              불러오는 중...
            </div>
          ) : uniqueProblems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant text-sm gap-3">
              <span className="material-symbols-outlined text-4xl opacity-30">quiz</span>
              <p>등록된 문제가 없습니다.</p>
              <button
                onClick={handleCreate}
                className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-full text-xs font-bold hover:bg-primary/20 transition-all"
              >
                <span className="material-symbols-outlined text-sm">add</span>
                첫 문제 추가하기
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-surface-container-low text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">
                  <tr>
                    <th className="px-6 py-4">문제 제목</th>
                    <th className="px-6 py-4 w-24">유형</th>
                    <th className="px-6 py-4 w-20">순서</th>
                    <th className="px-6 py-4 w-28 text-right">작업</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {uniqueProblems.map((prob) => (
                    <tr key={prob.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold">{prob.title}</p>
                        {prob.description && (
                          <p className="text-xs text-on-surface-variant mt-0.5 line-clamp-1"
                            dangerouslySetInnerHTML={{ __html: prob.description.replace(/<[^>]*>/g, " ").slice(0, 60) + "..." }}
                          />
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-[10px] font-bold rounded-full ${prob.type === "bug_fix" ? "bg-amber-100 text-amber-700" : "bg-primary/10 text-primary"}`}>
                          {prob.type === "bug_fix" ? "오류 찾기" : "문제 해결"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-on-surface-variant">
                        {prob.order_index}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(prob)}
                            className="p-1.5 text-on-surface-variant hover:text-primary transition-colors rounded-lg hover:bg-primary/10"
                            title="수정"
                          >
                            <span className="material-symbols-outlined text-base">edit</span>
                          </button>
                          <button
                            onClick={() => handleDelete(prob)}
                            disabled={deleting === prob.id}
                            className="p-1.5 text-on-surface-variant hover:text-error transition-colors rounded-lg hover:bg-error/10 disabled:opacity-30"
                            title="삭제"
                          >
                            <span className="material-symbols-outlined text-base">
                              {deleting === prob.id ? "progress_activity" : "delete"}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="p-4 bg-slate-50/50 border-t border-outline-variant/10 text-xs text-on-surface-variant">
            총 {uniqueProblems.length}개 문제 (수정·삭제 시 모든 반에 동일 적용)
          </div>
        </section>
      </AdminShell>
    );
  }

  // ── 문제 생성/수정 폼 뷰 ──────────────────────────────────
  return (
    <AdminShell activePage="exams">
      {/* 상단 뒤로가기 */}
      <div className="flex items-center gap-3 mb-2">
        <button
          onClick={() => setViewMode("list")}
          className="flex items-center gap-2 text-sm text-on-surface-variant hover:text-primary transition-colors font-medium"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          문제 목록으로
        </button>
        <span className="text-on-surface-variant/30">|</span>
        <span className="text-sm font-bold text-on-surface">
          {viewMode === "edit" ? "문제 수정" : "새 문제 추가"}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: 문제 유형 + 반 배정 */}
        <section className="lg:col-span-2 bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-outline-variant/15">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">edit_note</span>
              문제 설정
            </h2>
          </div>
          <div className="p-6 space-y-6 flex-1">
            {/* 문제 유형 */}
            <div>
              <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">
                문제 유형
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { key: "problem_solving", label: "문제 해결형", icon: "code" },
                    { key: "bug_fix", label: "오류 찾기형", icon: "bug_report" },
                  ] as const
                ).map(({ key, label, icon }) => (
                  <button
                    key={key}
                    onClick={() => setProblemType(key)}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl text-xs font-bold transition-all active:scale-95 ${
                      problemType === key
                        ? "bg-primary text-on-primary shadow-lg shadow-primary/20"
                        : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                    }`}
                  >
                    <span className="material-symbols-outlined text-2xl">{icon}</span>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* 반 배정 (신규 생성 시에만) */}
            {viewMode === "create" && (
              <div>
                <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">
                  반 배정
                </p>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5, 0].map((num) => (
                    <button
                      key={num}
                      onClick={() => toggleClass(num)}
                      className={`px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95 ${
                        selectedClasses.has(num)
                          ? num === 0
                            ? "bg-tertiary text-on-tertiary shadow-sm"
                            : "bg-primary text-on-primary shadow-lg shadow-primary/20"
                          : num === 0
                          ? "bg-tertiary-container text-on-tertiary-container hover:opacity-80"
                          : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                      }`}
                    >
                      {CLASS_LABELS[num]}
                    </button>
                  ))}
                </div>
                {selectedClasses.size > 0 && (
                  <p className="mt-2 text-xs text-on-surface-variant">
                    선택됨:{" "}
                    {Array.from(selectedClasses)
                      .sort()
                      .map((n) => CLASS_LABELS[n])
                      .join(", ")}
                  </p>
                )}
              </div>
            )}

            {/* 수정 시 적용 범위 표시 */}
            {viewMode === "edit" && (
              <div>
                <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-2">
                  적용 범위
                </p>
                <span className="px-3 py-1.5 text-xs font-bold rounded-full bg-primary-container text-on-primary-container">
                  전체 반 ({relatedProblemIds.length}개 반)
                </span>
                <p className="mt-2 text-[11px] text-on-surface-variant">저장 시 모든 반에 동일하게 적용됩니다.</p>
              </div>
            )}
          </div>

          {/* 저장 버튼 */}
          <div className="p-6 pt-0 space-y-3">
            <button
              onClick={handleSave}
              disabled={saving || !form.title.trim() || (viewMode === "create" && selectedClasses.size === 0)}
              className="w-full py-4 bg-gradient-to-br from-primary to-primary-fixed text-on-primary font-bold rounded-full shadow-sm hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40"
            >
              {saving ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                  저장 중...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined">save</span>
                  {viewMode === "edit" ? "수정 저장" : "문제 저장"}
                </>
              )}
            </button>
            {saveMsg && (
              <p className={`text-xs font-bold text-center ${saveMsg.startsWith("✓") ? "text-emerald-600" : "text-error"}`}>
                {saveMsg}
              </p>
            )}
          </div>
        </section>

        {/* Right: 문제 내용 입력 */}
        <section className="lg:col-span-3 bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-outline-variant/15">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">quiz</span>
              문제 내용 입력
            </h2>
          </div>
          <div className="p-6 space-y-5">
            {/* 문제 제목 */}
            <div>
              <label className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1.5 block">
                문제 제목
              </label>
              <input
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="예: Q1. 두 수의 합 구하기"
                className="w-full px-4 py-3 bg-surface-container-low rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {/* 문제 설명 */}
            <div>
              <label className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1.5 block">
                문제 설명 (HTML 태그 지원)
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                rows={5}
                placeholder="문제 설명을 입력하세요. <code>코드</code>, <b>굵게</b> 등 HTML 태그 사용 가능."
                className="w-full px-4 py-3 bg-surface-container-low rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 resize-y"
              />
              {form.description && (
                <div className="mt-2 px-4 py-3 bg-surface-container rounded-xl text-sm">
                  <p className="text-[10px] font-bold text-outline mb-1 uppercase">미리보기</p>
                  <p dangerouslySetInnerHTML={{ __html: form.description }} />
                </div>
              )}
            </div>

            {/* 초기 코드 */}
            <div>
              <label className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1.5 block">
                초기 코드
              </label>
              <textarea
                value={form.initial_code}
                onChange={(e) => setForm((prev) => ({ ...prev, initial_code: e.target.value }))}
                rows={7}
                placeholder="학생에게 보여줄 초기 코드를 입력하세요"
                className="w-full px-4 py-3 bg-surface-container-low rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/30 resize-y"
                spellCheck={false}
              />
            </div>

            {/* 입출력 예시 */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest">
                  입출력 예시
                </label>
                <button
                  onClick={addTestCase}
                  className="text-xs text-primary font-bold flex items-center gap-1 hover:opacity-70"
                >
                  <span className="material-symbols-outlined text-sm">add</span>
                  추가
                </button>
              </div>
              <div className="space-y-2">
                {form.test_cases.map((tc, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      value={tc.input}
                      onChange={(e) => updateTestCase(idx, "input", e.target.value)}
                      placeholder="입력값"
                      className="flex-1 px-3 py-2 bg-surface-container-low rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                    <span className="text-outline text-xs">→</span>
                    <input
                      value={tc.expected}
                      onChange={(e) => updateTestCase(idx, "expected", e.target.value)}
                      placeholder="예상 출력"
                      className="flex-1 px-3 py-2 bg-surface-container-low rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                    <button
                      onClick={() => removeTestCase(idx)}
                      disabled={form.test_cases.length === 1}
                      className="text-outline hover:text-error transition-colors disabled:opacity-30"
                    >
                      <span className="material-symbols-outlined text-base">close</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
