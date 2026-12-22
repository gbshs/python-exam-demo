"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { withBase } from "@/lib/basePath";
import { resetDemo } from "@/lib/demoStore";

const LINK = "px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 transition-colors";

/** 체험판임을 알리고 학생 화면과 관리자 화면을 오가게 해 주는 안내 막대 */
export default function DemoBar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const isAdmin = pathname.startsWith("/admin");
  const isExam = pathname.startsWith("/exam");
  // 각 화면의 버튼을 가리지 않는 자리에 둔다
  const position = isAdmin
    ? "right-4"
    : isExam
      ? "left-4"
      : "left-1/2 -translate-x-1/2";

  const handleReset = () => {
    if (!confirm("체험하면서 바꾼 내용을 모두 지우고 처음 상태로 되돌릴까요?")) return;
    resetDemo();
    window.location.href = withBase("/");
  };

  return (
    <div
      className={`print:hidden fixed bottom-4 ${position} z-[60] flex items-center gap-2 rounded-full bg-slate-900/90 text-white text-xs font-semibold shadow-xl py-2 pl-4 pr-2 whitespace-nowrap`}
    >
      <span>체험판 · 가짜 데이터</span>
      {!collapsed && (
        <>
          {isAdmin ? (
            <a className={LINK} href={withBase("/")}>학생 화면</a>
          ) : (
            // 시험 중에는 창을 떠나지 않도록 새 탭으로 연다
            <a className={LINK} href={withBase("/admin/")} target={isExam ? "_blank" : undefined}>
              관리자 화면
            </a>
          )}
          {!isExam && (
            <button type="button" className={LINK} onClick={handleReset}>처음 상태로</button>
          )}
        </>
      )}
      <button
        type="button"
        className="w-7 h-7 rounded-full hover:bg-white/15 transition-colors"
        onClick={() => setCollapsed((v) => !v)}
        aria-label={collapsed ? "안내 막대 펼치기" : "안내 막대 접기"}
      >
        {collapsed ? "+" : "–"}
      </button>
    </div>
  );
}
