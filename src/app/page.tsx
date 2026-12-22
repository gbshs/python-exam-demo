"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LandingScreen from "@/components/design/LandingScreen";
import { fetchDemoEntry, validateExamCode } from "@/lib/services";
import { useExamStore } from "@/store/examStore";

const ERROR_MESSAGES = {
  INVALID_CODE: "시험 코드 또는 개인 코드가 올바르지 않습니다.",
  EXAM_CLOSED: "현재 시험이 진행 중이 아닙니다.",
  ALREADY_USED: "이미 사용된 개인 코드입니다.",
  ALREADY_SUBMITTED: "이미 제출이 완료된 코드입니다.",
} as const;

export default function Home() {
  const router = useRouter();
  const setSession = useExamStore((s) => s.setSession);
  const reset = useExamStore((s) => s.reset);

  const [examCode, setExamCode] = useState("");
  const [personalCode, setPersonalCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // 체험판: 바로 시작할 수 있게 연습용 코드를 미리 채운다
  useEffect(() => {
    fetchDemoEntry().then((entry) => {
      if (!entry) return;
      setExamCode(entry.examCode);
      setPersonalCode(entry.personalCode);
    });
  }, []);

  const handleStart = async () => {
    if (!examCode.trim() || !personalCode.trim()) {
      setError("시험 코드와 개인 코드를 모두 입력해 주세요.");
      return;
    }
    setError("");
    setIsLoading(true);
    reset(); // 이전 세션 초기화 — 시작하기 클릭 시점에만 실행

    const normalizedExamCode = examCode.trim().toUpperCase();
    const normalizedPersonalCode = personalCode.trim().toUpperCase();

    const result = await validateExamCode(normalizedExamCode, normalizedPersonalCode);

    if (!result.valid) {
      setError(ERROR_MESSAGES[result.error ?? "INVALID_CODE"]);
      setIsLoading(false);
      return;
    }

    setSession(normalizedExamCode, normalizedPersonalCode, result.examId);
    // 전체화면 요청에 응답하지 않는 브라우저가 있어 1초까지만 기다린다
    await Promise.race([
      document.documentElement.requestFullscreen?.().catch(() => { /* 권한 거부 시 무시 */ }),
      new Promise((resolve) => setTimeout(resolve, 1000)),
    ]);
    router.push("/exam");
  };

  return (
    <LandingScreen
      examCode={examCode}
      personalCode={personalCode}
      onExamCodeChange={(v) => { setExamCode(v); setError(""); }}
      onPersonalCodeChange={(v) => { setPersonalCode(v); setError(""); }}
      onStart={handleStart}
      error={error}
      isLoading={isLoading}
    />
  );
}
