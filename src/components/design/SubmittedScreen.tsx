"use client";

import { useEffect, useState } from "react";
import { useExamStore } from "@/store/examStore";

interface SubmittedScreenProps {
  submittedAt?: string;
  studentId?: string;
}

export default function SubmittedScreen({
  submittedAt = "14:32:05",
  studentId,
}: SubmittedScreenProps) {
  const reset = useExamStore((s) => s.reset);
  const [displaySubmittedAt, setDisplaySubmittedAt] = useState(submittedAt);

  // 페이지 로드 시 localStorage에서 제출 시각 가져오기 및 세션 정리
  useEffect(() => {
    const stored = sessionStorage.getItem("exam-session");
    if (stored) {
      try {
        const session = JSON.parse(stored).state;
        if (session.submittedAt) {
          setDisplaySubmittedAt(session.submittedAt);
        }
      } catch (e) {
        console.error("Failed to parse exam session", e);
      }
    }

    // 3초 후 sessionStorage 정리
    const timer = setTimeout(() => {
      reset();
      sessionStorage.removeItem("exam-session");
    }, 3000);

    return () => clearTimeout(timer);
  }, [reset]);

  return (
    <div className="bg-background text-on-surface min-h-screen flex flex-col">
      {/* TopAppBar */}
      <header className="bg-slate-50/80 backdrop-blur-md fixed top-0 w-full z-50 flex justify-between items-center px-6 py-3 w-full font-headline tracking-tight">
        <div className="flex items-center gap-8">
          <span className="text-lg font-bold text-slate-900">2026 북곽 파이썬 1차 수행평가</span>
          <nav className="hidden md:flex gap-6">
            <a className="text-slate-500 hover:bg-sky-50 transition-colors px-3 py-1 rounded-lg" href="#">문제</a>
          </nav>
        </div>
      </header>

      {/* Main Content: Submission Success State */}
      <main className="flex-grow flex items-center justify-center pt-16 px-4">
        <div className="relative w-full max-w-2xl text-center">
          {/* Background Decorative Aura */}
          <div className="absolute inset-0 -z-10 flex items-center justify-center opacity-40">
            <div className="w-[400px] h-[400px] bg-secondary-container rounded-full blur-[100px]"></div>
          </div>

          {/* Content Card */}
          <div className="bg-surface-container-lowest rounded-[2rem] p-12 md:p-20 shadow-[0px_4px_20px_rgba(44,51,57,0.04),0px_10px_40px_rgba(44,51,57,0.06)] relative overflow-hidden">
            {/* Success Icon */}
            <div className="mb-10 inline-flex items-center justify-center w-28 h-28 bg-green-50 text-green-600 rounded-full relative">
              <div className="absolute inset-0 rounded-full animate-pulse bg-green-100/50 scale-125"></div>
              <span className="material-symbols-outlined text-[64px]" style={{ fontVariationSettings: "'wght' 300" }}>check_circle</span>
            </div>

            {/* Messaging */}
            <div className="space-y-4 relative">
              <h1 className="text-[2.5rem] md:text-[3.5rem] font-extrabold text-on-surface tracking-tight leading-tight">
                제출이 완료되었습니다.
              </h1>
              <p className="text-xl md:text-2xl font-medium text-on-surface-variant flex items-center justify-center gap-2">
                수고하셨습니다 😊
              </p>
              <div className="pt-8 space-y-2">
                <p className="text-sm font-medium text-outline uppercase tracking-widest">
                  창을 닫아도 됩니다.
                </p>
                <p className="text-sm font-medium text-outline uppercase tracking-widest">
                  전체화면을 종료하려면 ESC를 누르세요.
                </p>
              </div>
            </div>

            {/* Metadata Footer */}
            <div className="mt-12 pt-12 border-t border-outline-variant/15 flex flex-col items-center gap-2">
              <div className="flex items-center gap-2 bg-surface-container-low px-4 py-2 rounded-full">
                <span className="material-symbols-outlined text-sm text-secondary">schedule</span>
                <span className="text-sm font-semibold text-secondary tracking-wide">제출 시각 {displaySubmittedAt}</span>
              </div>
              {studentId && (
                <p className="text-[0.6875rem] text-on-surface-variant/60 font-medium">Student ID: {studentId}</p>
              )}
            </div>

            {/* Decorative Pattern */}
            <div className="absolute -bottom-8 -right-8 w-32 h-32 opacity-5 pointer-events-none">
              <svg className="text-primary" fill="none" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="40" stroke="currentColor" strokeDasharray="10 10" strokeWidth="2" />
                <path d="M50 10V90M10 50H90" stroke="currentColor" strokeWidth="2" />
              </svg>
            </div>
          </div>

          {/* Contextual Hint */}
          <p className="mt-8 text-on-surface-variant text-sm font-body max-w-xs mx-auto opacity-70">
            평가 결과는 담임 선생님 또는 담당 교과 선생님을 통해 공지될 예정입니다.
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-10 px-6 flex flex-col md:flex-row justify-between items-center gap-4 border-t border-outline-variant/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-[18px]">terminal</span>
          </div>
          <span className="font-headline font-bold text-on-surface tracking-tighter">경기북과학고등학교</span>
        </div>
        <div className="text-[0.6875rem] text-on-surface-variant flex gap-6">
          <span>© 2026 경기북과학고등학교</span>
          <a className="hover:text-primary transition-colors" href="#">시스템 매뉴얼</a>
          <a className="hover:text-primary transition-colors" href="#">개인정보 처리방침</a>
        </div>
      </footer>
    </div>
  );
}
