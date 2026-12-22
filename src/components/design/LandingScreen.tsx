"use client";

interface LandingScreenProps {
  examCode: string;
  personalCode: string;
  onExamCodeChange: (value: string) => void;
  onPersonalCodeChange: (value: string) => void;
  onStart: () => void;
  onAdminLogin?: () => void;
  error?: string;
  isLoading?: boolean;
}

export default function LandingScreen({
  examCode,
  personalCode,
  onExamCodeChange,
  onPersonalCodeChange,
  onStart,
  onAdminLogin,
  error,
  isLoading = false,
}: LandingScreenProps) {
  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col">
      {/* TopNavBar Shell */}
      <nav className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-md shadow-sm flex justify-between items-center px-8 h-16">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-primary">terminal</span>
          <span className="text-lg font-bold text-slate-900 tracking-tight font-headline">2026 북곽 파이썬 1차 수행평가</span>
        </div>
        <div className="flex items-center gap-6">
        </div>
      </nav>

      {/* Main Content Canvas */}
      <main className="flex-grow flex items-center justify-center px-6 pt-16">
        <div className="max-w-md w-full flex flex-col items-center text-center">
          {/* Hero Section */}
          <div className="mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-surface-container-low mb-6">
              <span className="material-symbols-outlined text-primary text-3xl">edit_note</span>
            </div>
            <h1 className="text-4xl font-extrabold text-on-surface tracking-tight mb-4">
              코드를 작성하고, 제출하세요.
            </h1>
            <p className="text-on-surface-variant text-lg font-medium leading-relaxed">
              시험 코드와 개인 코드를 입력하면 문제가 열립니다.
            </p>
          </div>

          {/* Form Container */}
          <div className="w-full bg-surface-container-lowest p-8 rounded-3xl shadow-sm space-y-6">
            <div className="space-y-4">
              {/* Input 1 */}
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-outline">
                  <span className="material-symbols-outlined text-[20px]">vpn_key</span>
                </div>
                <input
                  className="w-full pl-12 pr-4 py-4 bg-surface-container-low border-b-2 border-transparent focus:border-primary focus:ring-0 rounded-xl transition-all font-medium text-on-surface placeholder:text-outline-variant outline-none"
                  placeholder="시험 코드 입력"
                  type="text"
                  value={examCode}
                  onChange={(e) => onExamCodeChange(e.target.value)}
                />
              </div>
              {/* Input 2 */}
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-outline">
                  <span className="material-symbols-outlined text-[20px]">person_pin</span>
                </div>
                <input
                  className="w-full pl-12 pr-4 py-4 bg-surface-container-low border-b-2 border-transparent focus:border-primary focus:ring-0 rounded-xl transition-all font-medium text-on-surface placeholder:text-outline-variant outline-none"
                  placeholder="개인 코드 입력"
                  type="text"
                  value={personalCode}
                  onChange={(e) => onPersonalCodeChange(e.target.value)}
                />
              </div>
            </div>

            {/* 에러 메시지 */}
            {error && (
              <div className="flex items-center gap-2 px-4 py-3 bg-error-container/20 rounded-xl">
                <span className="material-symbols-outlined text-error text-base">error</span>
                <p className="text-sm font-medium text-error">{error}</p>
              </div>
            )}

            {/* Action Button */}
            <button
              className="w-full py-4 bg-gradient-to-br from-primary to-primary-fixed text-on-primary font-bold rounded-full text-lg shadow-sm hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={onStart}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                  확인 중...
                </>
              ) : (
                <>
                  시작하기
                  <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
                </>
              )}
            </button>
          </div>

          {/* Meta Information */}
          <div className="mt-8 flex flex-col items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-surface-container-high rounded-full">
              <span className="w-2 h-2 rounded-full bg-primary-fixed animate-pulse"></span>
              <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">System Status: Ready</span>
            </div>
            <div className="flex gap-4 text-outline-variant text-xs font-medium">
              <div className="flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">history</span>
                <span>제출 기한: 50분</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">gavel</span>
                <span>부정행위 방지 시스템 작동 중</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Decorative Layer */}
      <footer className="py-8 px-8 flex justify-between items-end opacity-50">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold text-outline uppercase tracking-[0.2em]">Institutional Access</span>
          <div className="flex gap-4">
            <div className="h-6 w-px bg-outline-variant"></div>
            <p className="text-xs text-on-surface-variant font-medium">경기북과학고등학교 전용</p>
          </div>
        </div>
        <div className="text-[10px] font-mono text-outline-variant">
          V.2.1.0-STABLE
        </div>
      </footer>

      {/* Background Decorative Elements */}
      <div className="fixed top-1/4 -right-20 w-96 h-96 bg-primary/5 rounded-full blur-[100px] pointer-events-none -z-10"></div>
      <div className="fixed bottom-1/4 -left-20 w-72 h-72 bg-secondary-container/20 rounded-full blur-[80px] pointer-events-none -z-10"></div>
    </div>
  );
}
