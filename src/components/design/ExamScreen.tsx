"use client";

import { useState } from "react";
import { REFERENCE_CONTENT } from "@/data/referenceContent";
import PythonEditor from "@/components/PythonEditor";

const REFERENCE_ITEMS = REFERENCE_CONTENT.map((r) => r.label);

interface IOExample {
  input: string;
  output: string;
}

interface TestResult {
  input: string;
  output: string;
  expected: string;
  passed: boolean;
  error?: string;
}

interface ExamScreenProps {
  problemLabel?: string;
  problemTitle: string;
  problemLevel?: string;
  problemPoints?: string;
  problemDescription: string;
  ioExamples?: IOExample[];
  code: string;
  onCodeChange: (value: string) => void;
  onTest: (input: string) => void;
  onSubmit: () => void;
  showSubmit?: boolean;
  timeLeft: string;
  problemIndex: number;
  problemTotal: number;
  personalCode?: string;
  onReferenceItemClick?: (item: string) => void;
  isReferenceOpen?: boolean;
  onReferenceToggle?: () => void;
  isRunning?: boolean;
  isPyodideLoading?: boolean;
  testStdout?: string;
  testResults?: TestResult[];
  testError?: string;
  onPrevProblem?: () => void;
  onNextProblem?: () => void;
  onSelectProblem?: (index: number) => void;
  problemsList?: { index: number; title: string }[];
}

export default function ExamScreen({
  problemLabel = "문제",
  problemTitle,
  problemLevel = "Level 2",
  problemPoints = "50pts",
  problemDescription,
  ioExamples = [],
  code,
  onCodeChange,
  onTest,
  onSubmit,
  showSubmit = false,
  timeLeft,
  problemIndex,
  problemTotal,
  personalCode,
  onReferenceItemClick,
  isReferenceOpen = false,
  onReferenceToggle,
  isRunning = false,
  isPyodideLoading = false,
  testStdout,
  testResults,
  testError,
  onPrevProblem,
  onNextProblem,
  onSelectProblem,
  problemsList = [],
}: ExamScreenProps) {
  const hasTestOutput = !!(testStdout || testError);
  const [refOpen, setRefOpen] = useState(false);
  const [selectedRefKey, setSelectedRefKey] = useState<string | null>(null);
  const [showProblemList, setShowProblemList] = useState(false);
  const selectedRefItem = REFERENCE_CONTENT.find((r) => r.key === selectedRefKey) ?? null;
  const [showInputModal, setShowInputModal] = useState(false);
  const [localInput, setLocalInput] = useState("");

  const handleRunClick = () => {
    if (code.includes("input(")) {
      setLocalInput("");
      setShowInputModal(true);
    } else {
      onTest("");
    }
  };

  return (
    <div className="bg-surface text-on-surface font-body selection:bg-primary-fixed selection:text-on-primary-fixed">
      {/* TopAppBar */}
      <header className="bg-slate-50/80 backdrop-blur-md fixed top-0 w-full z-50 flex justify-between items-center px-6 py-3 shadow-sm">
        <div className="flex items-center gap-8">
          <span className="text-lg font-bold text-slate-900 tracking-tighter">2026 북곽 파이썬 1차 수행평가</span>
          <nav className="hidden md:flex gap-6 items-center">
            <a className="font-headline font-semibold tracking-tight text-sm text-sky-700 border-b-2 border-sky-600 hover:text-sky-600 transition-colors active:scale-95 duration-150" href="#">
              문제
            </a>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          {personalCode && (
            <span className="font-headline font-semibold tracking-tight text-sm text-slate-500">
              {personalCode}
            </span>
          )}
        </div>
      </header>

      {/* Sidebar */}
      <aside className="bg-slate-100 h-full w-20 flex flex-col items-center py-4 fixed left-0 top-14 h-[calc(100vh-3.5rem)] z-40">
        <div className="flex flex-col gap-6 items-center w-full">
          <div className="group relative">
            <button 
              className="relative flex items-center justify-center w-12 h-12 rounded-xl bg-sky-100 text-sky-700 shadow-[0_0_15px_rgba(14,165,233,0.2)] scale-110 duration-200"
              onClick={() => setShowProblemList(!showProblemList)}
            >
              <span className="material-symbols-outlined">description</span>
            </button>
            <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-on-surface text-surface px-2 py-1 rounded text-[10px] font-label opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">문제 목록</span>
          </div>
          <div className="group relative">
            <button className="flex items-center justify-center w-12 h-12 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-xl transition-all">
              <span className="material-symbols-outlined">history</span>
            </button>
            <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-on-surface text-surface px-2 py-1 rounded text-[10px] font-label opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">제출 이력</span>
          </div>
          <div className="group relative">
            <button className="flex items-center justify-center w-12 h-12 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-xl transition-all">
              <span className="material-symbols-outlined">forum</span>
            </button>
            <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-on-surface text-surface px-2 py-1 rounded text-[10px] font-label opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">토론</span>
          </div>
          <div className="group relative">
            <button className="flex items-center justify-center w-12 h-12 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-xl transition-all">
              <span className="material-symbols-outlined">edit_note</span>
            </button>
            <span className="absolute left-16 top-1/2 -translate-y-1/2 bg-on-surface text-surface px-2 py-1 rounded text-[10px] font-label opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">메모</span>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="ml-20 pt-14 h-screen flex overflow-hidden">
        {/* Left Panel: Problem Area */}
        <section className="w-1/2 h-full flex flex-col bg-surface-container-low border-r border-outline-variant/15 overflow-y-auto no-scrollbar">
          <div className="px-8 py-10 max-w-2xl mx-auto w-full">
            <div className="mb-8">
              <span className="text-primary font-bold tracking-widest text-[0.65rem] uppercase">{problemLabel}</span>
              <h1 className="text-3xl font-headline font-extrabold text-on-surface mt-2 tracking-tight">{problemTitle}</h1>
            </div>
            <article className="prose prose-slate max-w-none text-on-surface leading-relaxed">
              <p className="text-base font-body text-on-surface-variant mb-6"
                dangerouslySetInnerHTML={{ __html: problemDescription }}
              />
              {ioExamples.length > 0 && (
                <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/5 my-8">
                  <h3 className="text-sm font-bold text-on-surface mb-3 flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-base">lightbulb</span> 입출력 예시
                  </h3>
                  <table className="w-full text-sm font-mono border-collapse">
                    <thead>
                      <tr className="text-left text-on-surface-variant">
                        <th className="pb-2 pr-4 border-b border-outline-variant/10">입력</th>
                        <th className="pb-2 border-b border-outline-variant/10">출력</th>
                      </tr>
                    </thead>
                    <tbody className="text-on-surface">
                      {ioExamples.map((ex, i) => (
                        <tr key={i}>
                          <td className="py-3 pr-4">{ex.input}</td>
                          <td className="py-3">{ex.output}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>


            {/* 문제 목록 모달 */}
            {showProblemList && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-surface rounded-2xl p-6 max-w-sm w-full max-h-96 overflow-y-auto shadow-2xl">
                  <h2 className="text-lg font-bold text-on-surface mb-4">문제 목록</h2>
                  <div className="grid grid-cols-3 gap-2">
                    {problemsList.map((p) => (
                      <button
                        key={p.index}
                        onClick={() => {
                          onSelectProblem?.(p.index);
                          setShowProblemList(false);
                        }}
                        className={`p-3 rounded-lg font-semibold text-sm transition-all ${
                          p.index === problemIndex - 1
                            ? "bg-primary text-white"
                            : "bg-surface-container-high text-on-surface hover:bg-surface-container-highest"
                        }`}
                      >
                        {p.index + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowProblemList(false)}
                    className="mt-4 w-full px-4 py-2 rounded-lg bg-surface-container-high text-on-surface hover:bg-surface-container-highest transition-colors"
                  >
                    닫기
                  </button>
                </div>
              </div>
            )}

            {/* Collapsible Reference */}
            <div className="mt-12 space-y-3">
              <button
                className="w-full flex items-center justify-between p-4 bg-surface-container-high/60 rounded-xl hover:bg-surface-container-high transition-colors text-on-surface"
                type="button"
                onClick={() => { setRefOpen((v) => !v); onReferenceToggle?.(); }}
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary">library_books</span>
                  <span className="text-sm font-semibold">파이썬 기초 문법 참고자료</span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant">
                  {refOpen ? "expand_less" : "expand_more"}
                </span>
              </button>
              {refOpen && (
                <div className="grid grid-cols-1 gap-2">
                  {REFERENCE_CONTENT.map((ref) => {
                    const isOpen = selectedRefKey === ref.key;
                    return (
                      <div key={ref.key} className="bg-surface-container-lowest rounded-xl overflow-hidden">
                        <button
                          className="group flex items-center justify-between px-5 py-4 w-full text-left hover:bg-surface-container-low transition-colors"
                          onClick={() => {
                            onReferenceItemClick?.(ref.label);
                            setSelectedRefKey((prev) => (prev === ref.key ? null : ref.key));
                          }}
                        >
                          <span className="text-sm font-medium">{ref.label}</span>
                          <span className="material-symbols-outlined text-outline-variant group-hover:text-primary transition-colors">
                            {isOpen ? "expand_less" : "expand_more"}
                          </span>
                        </button>
                        {isOpen && (
                          <div className="border-t border-outline-variant/10 px-5 py-4 space-y-5">
                            {ref.sections.map((sec, si) => (
                              <div key={si} className="space-y-2">
                                <h4 className="text-xs font-bold text-primary uppercase tracking-widest">{sec.title}</h4>
                                {sec.description && (
                                  <p className="text-sm text-on-surface-variant leading-relaxed">{sec.description}</p>
                                )}
                                {sec.code && (
                                  <pre className="bg-surface-container-low rounded-xl px-4 py-3 text-xs font-mono text-on-surface overflow-x-auto no-scrollbar leading-relaxed whitespace-pre">
                                    <code>{sec.code}</code>
                                  </pre>
                                )}
                                {sec.notes && sec.notes.length > 0 && (
                                  <ul className="space-y-1">
                                    {sec.notes.map((note, ni) => (
                                      <li key={ni} className="flex items-start gap-2 text-xs text-on-surface-variant">
                                        <span className="material-symbols-outlined text-tertiary text-sm shrink-0 mt-0.5">info</span>
                                        <span>{note}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right Panel: Code Area */}
        <section className="w-1/2 h-full flex flex-col bg-surface relative">
          {/* Code Header */}
          <div className="flex items-center justify-between px-6 py-4 bg-surface-container-lowest border-b border-outline-variant/10">
            <div className="flex items-center gap-2">
              <span className="text-primary font-bold tracking-widest text-[0.65rem] uppercase">코드 작성</span>
              <div className="h-1 w-1 bg-outline-variant/30 rounded-full"></div>
              <span className="text-on-surface-variant text-xs font-mono">solution.py</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                className="p-2 text-on-surface-variant hover:bg-surface-container-low rounded-lg transition-colors"
                onClick={() => onCodeChange("")}
              >
                <span className="material-symbols-outlined text-lg">refresh</span>
              </button>
              <button className="p-2 text-on-surface-variant hover:bg-surface-container-low rounded-lg transition-colors">
                <span className="material-symbols-outlined text-lg">settings</span>
              </button>
            </div>
          </div>

          {/* Code Editor Area */}
          <div className="flex-grow overflow-hidden" style={{ minHeight: 0 }}>
            <PythonEditor
              value={code}
              onChange={onCodeChange}
              height="100%"
            />
          </div>


          {/* Action Bar */}
          <div className="p-6 bg-surface flex items-center justify-between border-t border-outline-variant/10">
            <div className="flex items-center gap-4">
              <button
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-high text-on-secondary-container text-sm font-semibold hover:bg-surface-container-highest transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={onPrevProblem}
                disabled={problemIndex === 1}
              >
                <span className="material-symbols-outlined text-lg">arrow_back</span>
                이전
              </button>
              <button
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-high text-on-secondary-container text-sm font-semibold hover:bg-surface-container-highest transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleRunClick}
                disabled={isRunning || isPyodideLoading}
              >
                <span className={`material-symbols-outlined text-lg ${isRunning ? "animate-spin" : ""}`}>
                  {isPyodideLoading ? "downloading" : isRunning ? "progress_activity" : "play_arrow"}
                </span>
                {isPyodideLoading ? "로딩 중..." : isRunning ? "실행 중..." : "실행"}
              </button>
              <button
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-high text-on-secondary-container text-sm font-semibold hover:bg-surface-container-highest transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={onNextProblem}
                disabled={problemIndex === problemTotal}
              >
                다음
                <span className="material-symbols-outlined text-lg">arrow_forward</span>
              </button>
            </div>
            {showSubmit && (
              <button
                className="flex items-center gap-2 px-8 py-2.5 rounded-full bg-gradient-to-br from-primary to-primary-fixed text-white text-sm font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all"
                onClick={onSubmit}
              >
                최종 제출
                <span className="material-symbols-outlined text-lg">send</span>
              </button>
            )}
          </div>

          {/* 테스트 실행 결과 패널 */}
          {hasTestOutput && (
            <div className="border-t border-outline-variant/10 bg-surface-container-low max-h-48 overflow-y-auto no-scrollbar">
              <div className="px-6 py-3 flex items-center gap-2 border-b border-outline-variant/10">
                <span className="material-symbols-outlined text-sm text-on-surface-variant">terminal</span>
                <span className="text-[0.65rem] font-bold text-on-surface-variant uppercase tracking-widest">실행 결과</span>
              </div>
              <div className="px-6 py-4 font-mono text-xs space-y-2">
                {testError && (
                  <div className="text-error whitespace-pre-wrap">{testError}</div>
                )}
                {testStdout && (
                  <div className="text-on-surface whitespace-pre-wrap">{testStdout}</div>
                )}
              </div>
            </div>
          )}
        </section>
      </main>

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
              onKeyDown={(e) => { if (e.key === "Enter" && e.ctrlKey) { setShowInputModal(false); onTest(localInput); } }}
              style={{ width: "100%", minHeight: "80px", padding: "10px 12px", fontFamily: "monospace", fontSize: "13px", borderRadius: "8px", border: "1px solid rgba(0,0,0,0.15)", resize: "vertical", outline: "none", boxSizing: "border-box", marginBottom: "16px" }}
            />
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button
                onClick={() => setShowInputModal(false)}
                style={{ padding: "8px 20px", borderRadius: "999px", fontSize: "13px", fontWeight: "600", background: "#f1f3f4", border: "none", cursor: "pointer" }}
              >
                취소
              </button>
              <button
                onClick={() => { setShowInputModal(false); onTest(localInput); }}
                style={{ padding: "8px 20px", borderRadius: "999px", fontSize: "13px", fontWeight: "600", background: "#0ea5e9", color: "white", border: "none", cursor: "pointer" }}
              >
                실행
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Progress Floating Widget */}
      <div className="fixed top-20 right-8 flex flex-col gap-2 pointer-events-none">
        <div className="flex items-center gap-4 bg-surface-container-lowest/80 backdrop-blur-md p-3 px-5 rounded-2xl shadow-xl border border-outline-variant/10 pointer-events-auto">
          <div className="relative">
            <div className="w-10 h-10 rounded-full border-4 border-surface-container-high flex items-center justify-center">
              <span className="text-[0.6rem] font-bold">{problemIndex} / {problemTotal}</span>
            </div>
            <div className="absolute inset-0 rounded-full bg-secondary-container/30 blur-md animate-pulse"></div>
          </div>
          <div>
            <p className="text-[0.6rem] font-bold text-on-surface-variant uppercase tracking-widest">남은 시간</p>
            <p className="text-lg font-headline font-extrabold text-on-surface tracking-tight">{timeLeft}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
