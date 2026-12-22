"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

type ActivePage = "dashboard" | "exams" | "codes" | "grading" | "logs";

interface AdminShellProps {
  activePage: ActivePage;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  key: ActivePage;
  label: string;
  icon: string;
  href: string;
  fill?: boolean;
}[] = [
  { key: "dashboard", label: "대시보드", icon: "dashboard", href: "/admin" },
  { key: "exams", label: "문제 관리", icon: "quiz", href: "/admin/exams" },
  { key: "codes", label: "코드 생성", icon: "key", href: "/admin/codes" },
  { key: "grading", label: "채점", icon: "fact_check", href: "/admin/grading", fill: true },
  { key: "logs", label: "로그", icon: "manage_search", href: "/admin/logs" },
];

export default function AdminShell({ activePage, children }: AdminShellProps) {
  const router = useRouter();

  // 체험판에는 인증이 없다. 로그아웃은 로그인 화면을 보여 주기만 한다.
  const handleLogout = () => router.push("/admin/login");

  return (
    <div className="bg-surface text-on-surface antialiased flex min-h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="print:hidden flex flex-col py-8 bg-slate-50 h-screen w-64 font-headline tracking-tight font-semibold flex-shrink-0 sticky top-0">
        <div className="px-6 mb-10">
          <h1 className="text-xl font-bold text-sky-900">경기북과학고등학교</h1>
          <p className="text-xs text-on-surface-variant font-medium mt-1">
            2026 파이썬 1차 수행평가
          </p>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={
                  isActive
                    ? "text-sky-700 bg-white rounded-l-full ml-4 pl-4 py-3 flex items-center gap-3"
                    : "text-slate-500 hover:text-sky-600 ml-4 pl-4 py-3 transition-colors flex items-center gap-3"
                }
              >
                <span
                  className="material-symbols-outlined"
                  style={
                    isActive && item.fill
                      ? { fontVariationSettings: "'FILL' 1" }
                      : undefined
                  }
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="px-6 pt-6 mt-6 bg-slate-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container">
              <span className="material-symbols-outlined">person</span>
            </div>
            <div>
              <p className="text-sm font-bold">관리자</p>
              <p className="text-[10px] uppercase tracking-wider text-on-surface-variant">
                System Manager
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full text-xs text-on-surface-variant hover:text-error transition-colors font-medium pb-2 text-left"
          >
            로그아웃
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col relative overflow-y-auto">
        {/* TopBar */}
        <header className="print:hidden sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-slate-100/50 shadow-sm shadow-slate-200/50 h-16 px-8 flex justify-between items-center text-sm">
          <div className="flex items-center gap-2">
            {NAV_ITEMS.find((n) => n.key === activePage) && (
              <>
                <span className="material-symbols-outlined text-primary text-[18px]">
                  {NAV_ITEMS.find((n) => n.key === activePage)?.icon}
                </span>
                <h2 className="font-bold text-on-surface">
                  {NAV_ITEMS.find((n) => n.key === activePage)?.label}
                </h2>
              </>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="ml-2 w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container font-bold text-sm ring-2 ring-primary/10">
              A
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-8 space-y-8">{children}</div>

        {/* Footer */}
        <footer className="print:hidden mt-auto px-8 py-3 bg-white border-t border-slate-100 flex justify-between items-center text-[10px] font-bold text-on-surface-variant">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
              SERVER: OPTIMAL
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
              API: CONNECTED
            </span>
          </div>
          <div className="tracking-widest opacity-50">
            © 2026 경기북과학고등학교 정보과
          </div>
        </footer>
      </main>

      {/* Ambient */}
      <div className="print:hidden fixed bottom-8 right-8 pointer-events-none">
        <div className="w-32 h-32 bg-secondary-container/20 blur-3xl rounded-full"></div>
      </div>
    </div>
  );
}
