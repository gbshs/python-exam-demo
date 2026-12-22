"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("demo@example.com");
  const [pw, setPw] = useState("demo1234");

  // 체험판: 입력값은 어디에도 보내거나 저장하지 않고 바로 관리자 화면으로 넘어간다
  const handleLogin = () => {
    if (!email || !pw) return;
    router.push("/admin");
  };

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col items-center justify-center px-4">
      {/* 배경 장식 */}
      <div className="fixed top-1/4 -right-20 w-96 h-96 bg-primary/5 rounded-full blur-[100px] pointer-events-none -z-10" />
      <div className="fixed bottom-1/4 -left-20 w-72 h-72 bg-secondary-container/20 rounded-full blur-[80px] pointer-events-none -z-10" />

      <div className="w-full max-w-sm">
        {/* 헤더 */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-surface-container-low mb-5">
            <span className="material-symbols-outlined text-primary text-2xl">admin_panel_settings</span>
          </div>
          <h1 className="text-2xl font-headline font-extrabold text-on-surface tracking-tight">관리자 로그인</h1>
          <p className="text-sm text-on-surface-variant mt-1">경기북과학고등학교 전용</p>
        </div>

        {/* 폼 */}
        <div className="bg-surface-container-lowest p-8 rounded-3xl shadow-sm space-y-5">
          <div className="relative">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-outline">
              <span className="material-symbols-outlined text-[20px]">person</span>
            </div>
            <input
              className="w-full pl-12 pr-4 py-4 bg-surface-container-low border-b-2 border-transparent focus:border-primary focus:ring-0 rounded-xl transition-all font-medium text-on-surface placeholder:text-outline-variant outline-none"
              placeholder="이메일"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-outline">
              <span className="material-symbols-outlined text-[20px]">lock</span>
            </div>
            <input
              className="w-full pl-12 pr-4 py-4 bg-surface-container-low border-b-2 border-transparent focus:border-primary focus:ring-0 rounded-xl transition-all font-medium text-on-surface placeholder:text-outline-variant outline-none"
              placeholder="비밀번호"
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />
          </div>

          <p className="text-xs text-on-surface-variant text-center">
            체험판이라 실제 계정이 필요 없습니다. 그대로 로그인을 눌러 주세요.
          </p>

          <button
            className="w-full py-4 bg-gradient-to-br from-primary to-primary-fixed text-on-primary font-bold rounded-full text-base shadow-sm hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleLogin}
            disabled={!email || !pw}
          >
            로그인
          </button>
        </div>

        <p className="text-center text-xs text-outline mt-6">
          © 2026 경기북과학고등학교 정보과
        </p>
      </div>
    </div>
  );
}
