"use client";

import type { SecurityViolation } from "@/hooks/useSecurityGuard";

interface Props {
  violation: SecurityViolation;
  onDismiss: () => void;
  timeLeft: string;
}

export default function SecurityWarningModal({ violation, onDismiss, timeLeft }: Props) {
  const isTabSwitch = violation.type === "tab_switch";

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-inverse-surface/40 backdrop-blur-sm">
      <div className="bg-surface-container-lowest rounded-[2rem] p-10 max-w-sm w-full mx-4 shadow-[0px_4px_20px_rgba(44,51,57,0.06),0px_10px_40px_rgba(44,51,57,0.10)] relative overflow-hidden">
        {/* 아이콘 */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 rounded-full bg-error/10 flex items-center justify-center">
            <span
              className="material-symbols-outlined text-error"
              style={{ fontSize: 40 }}
            >
              {isTabSwitch ? "tab" : "fullscreen_exit"}
            </span>
          </div>
        </div>

        {/* 텍스트 */}
        <div className="text-center space-y-3 mb-8">
          <h2 className="text-xl font-headline font-extrabold text-on-surface tracking-tight">
            경고 — 부정행위 감지
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-line">
            {violation.message}
          </p>
          <p className="text-xs font-bold text-error uppercase tracking-widest">
            위반 횟수: {violation.count}회
          </p>
          <p className="text-[0.65rem] text-outline leading-relaxed">
            이 사항은 기록되어 담당 선생님에게 전달됩니다.
          </p>
        </div>

        {/* 타이머 */}
        <div className="flex items-center justify-center gap-2 mb-4 py-2 px-5 rounded-full bg-surface-container-high mx-auto w-fit">
          <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>timer</span>
          <span className="text-sm font-bold text-on-surface tabular-nums">{timeLeft}</span>
        </div>

        {/* 버튼 */}
        <button
          className="w-full py-3.5 bg-gradient-to-br from-primary to-primary-fixed text-on-primary font-bold rounded-full text-sm shadow-sm hover:opacity-90 active:scale-[0.98] transition-all"
          onClick={onDismiss}
        >
          시험으로 돌아가기
        </button>

        {/* 장식 */}
        <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-error/5 rounded-full blur-2xl pointer-events-none" />
      </div>
    </div>
  );
}
