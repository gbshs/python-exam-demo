"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import ExamScreen from "@/components/design/ExamScreen";
import SecurityWarningModal from "@/components/SecurityWarningModal";
import { useExamStore } from "@/store/examStore";
import { usePyodide } from "@/hooks/usePyodide";
import { useSecurityGuard } from "@/hooks/useSecurityGuard";
import { fetchProblems, upsertCode } from "@/lib/services";

const EXAM_DURATION_SEC = 50 * 60; // 50분

export default function ExamPage() {
  const router = useRouter();
  const {
    personalCode,
    examId,
    problems,
    currentProblemIndex,
    codes,
    isSubmitted,
    setProblems,
    setCode,
    setCurrentProblem,
    markSubmitted,
  } = useExamStore();

  const startedAt = useExamStore((s) => s.startedAt);
  const [timeLeft, setTimeLeft] = useState(EXAM_DURATION_SEC);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [showTimeoutModal, setShowTimeoutModal] = useState(false);
  const [timeoutCountdown, setTimeoutCountdown] = useState(3);
  const [mounted, setMounted] = useState(false);

  const { isLoading: isPyodideLoading, isRunning, result: testResult, runCode, ensurePyodide } = usePyodide();
  const { violation, dismissViolation } = useSecurityGuard(personalCode, !!personalCode);

  // 이벤트 핸들러 ref — 타이머 만료 시 직접 제거용
  const beforeUnloadHandlerRef = useRef<((e: BeforeUnloadEvent) => void) | null>(null);
  const popStateHandlerRef = useRef<(() => void) | null>(null);
  // 중복 제출 방지 — setInterval 콜백에서 state를 못 읽으므로 ref로 관리
  const isSubmittingRef = useRef(false);
  const submittedRef = useRef(false);
  // 타임아웃 모달 타이머 ref — 확인 버튼 클릭 시 취소용
  const autoSubmitTidRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownCidRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 새로고침·탭 닫기 경고 — 핸들러를 ref에 저장해 타이머 만료 시 직접 제거 가능
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    beforeUnloadHandlerRef.current = handler;
    window.addEventListener("beforeunload", handler);
    return () => {
      window.removeEventListener("beforeunload", handler);
      beforeUnloadHandlerRef.current = null;
    };
  }, []);

  // 뒤로가기 차단 — 핸들러를 ref에 저장
  useEffect(() => {
    history.pushState(null, "", window.location.href);
    const handler = () => history.pushState(null, "", window.location.href);
    popStateHandlerRef.current = handler;
    window.addEventListener("popstate", handler);
    return () => {
      window.removeEventListener("popstate", handler);
      popStateHandlerRef.current = null;
    };
  }, []);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!mounted) return;
    if (!personalCode || !examId) {
      router.replace("/");
    } else if (isSubmitted) {
      router.replace("/submitted");
    }
  }, [mounted, personalCode, examId, isSubmitted, router]);

  useEffect(() => {
    if (!examId || problems.length > 0) return;
    fetchProblems(examId)
      .then((ps) => {
        if (ps.length === 0) setLoadError("문제를 찾을 수 없습니다.");
        else setProblems(ps);
      })
      .catch(() => setLoadError("문제를 불러오는 중 오류가 발생했습니다."));
  }, [examId, problems.length, setProblems]);

  useEffect(() => {
    ensurePyodide();
  }, [ensurePyodide]);

  // ── 실제 제출 로직 (수동·타이머 공용) ─────────────────────────────────
  const performSubmit = useCallback(async () => {
    if (submittedRef.current || !examId || !personalCode) return;
    submittedRef.current = true;
    try {
      await Promise.all(
        problems.map((p) =>
          upsertCode(examId, personalCode, p.id, codes[p.id] ?? p.initial_code, true)
        )
      );
      markSubmitted();
      router.push("/submitted");
    } catch {
      submittedRef.current = false;
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [problems, examId, personalCode, codes, markSubmitted, router]);

  const performSubmitRef = useRef(performSubmit);
  useEffect(() => { performSubmitRef.current = performSubmit; }, [performSubmit]);

  // ── 타이머 만료 처리 ───────────────────────────────────────────────────
  const handleTimerExpired = useCallback(() => {
    // 수동 제출이 이미 진행 중이면 타이머 자동 제출 무시 (race condition 방지)
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    // 1. beforeunload 즉시 제거 (자동 제출 시 브라우저 이탈 경고 불필요)
    if (beforeUnloadHandlerRef.current) {
      window.removeEventListener("beforeunload", beforeUnloadHandlerRef.current);
      beforeUnloadHandlerRef.current = null;
    }
    // 2. 뒤로가기 차단 해제
    if (popStateHandlerRef.current) {
      window.removeEventListener("popstate", popStateHandlerRef.current);
      popStateHandlerRef.current = null;
    }

    // 3. 열려 있던 수동 제출 확인 모달 닫기 (두 모달 동시 노출 방지)
    setShowConfirm(false);

    // 4. 타임아웃 모달 표시
    setShowTimeoutModal(true);
    setTimeoutCountdown(3);

    // 카운트다운 표시 (1초마다 감소)
    let count = 3;
    countdownCidRef.current = setInterval(() => {
      count = Math.max(0, count - 1);
      setTimeoutCountdown(count);
    }, 1000);

    // 4. 3초 후 자동 제출
    autoSubmitTidRef.current = setTimeout(() => {
      if (countdownCidRef.current) {
        clearInterval(countdownCidRef.current);
        countdownCidRef.current = null;
      }
      performSubmitRef.current();
    }, 3000);
  }, []);

  const handleTimerExpiredRef = useRef(handleTimerExpired);
  useEffect(() => { handleTimerExpiredRef.current = handleTimerExpired; }, [handleTimerExpired]);

  // 타임아웃 모달 확인 버튼 — 3초 기다리지 않고 즉시 제출
  const handleTimeoutConfirm = useCallback(() => {
    if (autoSubmitTidRef.current) {
      clearTimeout(autoSubmitTidRef.current);
      autoSubmitTidRef.current = null;
    }
    if (countdownCidRef.current) {
      clearInterval(countdownCidRef.current);
      countdownCidRef.current = null;
    }
    performSubmitRef.current();
  }, []);

  // ── 수동 제출 ──────────────────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    // 타이머 자동 제출이 이미 진행 중이면 무시 (race condition 방지)
    if (isSubmittingRef.current || !examId || !personalCode) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setShowConfirm(false);
    await performSubmitRef.current();
  }, [examId, personalCode]);

  // ── 타이머 — startedAt 기반 절대 시간 계산 ────────────────────────────
  // · visibilitychange 리스너로 탭 복귀 시 즉시 보정
  useEffect(() => {
    if (!personalCode || !startedAt) return;
    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, EXAM_DURATION_SEC - elapsed);
      setTimeLeft(remaining);
      if (remaining <= 0) {
        clearInterval(id);
        handleTimerExpiredRef.current();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    const onVisible = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [personalCode, startedAt]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const currentProblem = problems[currentProblemIndex];
  const currentCode = currentProblem ? (codes[currentProblem.id] ?? currentProblem.initial_code) : "";

  const handleCodeChange = useCallback(
    (value: string) => {
      if (isSubmitted || !currentProblem) return;
      setCode(currentProblem.id, value);
    },
    [isSubmitted, currentProblem, setCode]
  );

  const handleTest = useCallback(async (input: string) => {
    if (!currentProblem) return;
    await runCode(currentCode, input);
  }, [currentProblem, currentCode, runCode]);

  const handleSubmitRequest = useCallback(() => {
    setShowConfirm(true);
  }, []);

  const handlePrevProblem = useCallback(async () => {
    if (currentProblemIndex > 0 && currentProblem && examId && personalCode) {
      await upsertCode(examId, personalCode, currentProblem.id, currentCode);
      setCurrentProblem(currentProblemIndex - 1);
    }
  }, [currentProblemIndex, currentProblem, examId, personalCode, currentCode, setCurrentProblem]);

  const handleNextProblem = useCallback(async () => {
    if (currentProblemIndex < problems.length - 1 && currentProblem && examId && personalCode) {
      await upsertCode(examId, personalCode, currentProblem.id, currentCode);
      setCurrentProblem(currentProblemIndex + 1);
    }
  }, [currentProblemIndex, problems.length, currentProblem, examId, personalCode, currentCode, setCurrentProblem]);

  const handleSelectProblem = useCallback(async (index: number) => {
    if (currentProblem && examId && personalCode) {
      await upsertCode(examId, personalCode, currentProblem.id, currentCode);
    }
    setCurrentProblem(index);
  }, [currentProblem, examId, personalCode, currentCode, setCurrentProblem]);

  if (loadError) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-on-surface-variant">
        {loadError}
      </div>
    );
  }

  if (!currentProblem) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-on-surface-variant">
        <span className="material-symbols-outlined animate-spin mr-2">progress_activity</span>
        문제를 불러오는 중...
      </div>
    );
  }

  return (
    <>
      <ExamScreen
        problemLabel="문제"
        problemTitle={currentProblem.title}
        problemDescription={currentProblem.description}
        ioExamples={currentProblem.test_cases.map((tc) => ({
          input: tc.input,
          output: tc.expected,
        }))}
        code={currentCode}
        onCodeChange={handleCodeChange}
        onTest={handleTest}
        onSubmit={handleSubmitRequest}
        showSubmit={currentProblemIndex === problems.length - 1}
        timeLeft={formatTime(timeLeft)}
        problemIndex={currentProblemIndex + 1}
        problemTotal={problems.length}
        personalCode={personalCode}
        isRunning={isRunning}
        isPyodideLoading={isPyodideLoading}
        testStdout={testResult?.stdout}
        testError={testResult?.hasError ? testResult.errorMsg : undefined}
        onPrevProblem={handlePrevProblem}
        onNextProblem={handleNextProblem}
        onSelectProblem={handleSelectProblem}
        problemsList={problems.map((p, i) => ({ index: i, title: p.title }))}
      />

      {violation && (
        <SecurityWarningModal
          violation={violation}
          onDismiss={dismissViolation}
          timeLeft={formatTime(timeLeft)}
        />
      )}

      {/* 수동 제출 확인 모달 */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full mx-4 text-center">
            <p className="text-base font-bold text-on-surface mb-1">정말 최종 제출하시겠습니까?</p>
            <p className="text-sm text-on-surface-variant mb-8">제출 후에는 수정할 수 없습니다.</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-6 py-2.5 rounded-full text-sm font-bold bg-surface-container-high text-on-surface hover:bg-surface-container-highest transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-full text-sm font-bold bg-primary text-on-primary hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isSubmitting ? "제출 중..." : "확인"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 타이머 만료 자동 제출 모달 */}
      {showTimeoutModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60">
          <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full mx-4 text-center">
            <p className="text-base font-bold text-on-surface mb-2">시간이 종료되었습니다.</p>
            <p className="text-sm text-on-surface-variant mb-6">자동으로 제출됩니다.</p>
            <p className="text-5xl font-extrabold text-primary tabular-nums mb-8">{timeoutCountdown}</p>
            <button
              onClick={handleTimeoutConfirm}
              className="w-full py-3 rounded-full text-sm font-bold bg-primary text-on-primary hover:opacity-90 transition-opacity"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </>
  );
}
