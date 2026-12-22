"use client";

import { useEffect, useState, useCallback } from "react";
import AdminShell from "@/components/AdminShell";
import { fetchSecurityLogs } from "@/lib/services";
import type { SecurityLog } from "@/types/exam";

type EventFilter = "all" | "tab_switch" | "fullscreen_exit";

export default function LogsPage() {
  const [logs, setLogs] = useState<SecurityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [eventFilter, setEventFilter] = useState<EventFilter>("all");

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchSecurityLogs();
    setLogs(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = logs.filter((log) => {
    const matchCode = filter
      ? log.personal_code.toLowerCase().includes(filter.toLowerCase())
      : true;
    const matchEvent =
      eventFilter === "all" ? true : log.event_type === eventFilter;
    return matchCode && matchEvent;
  });

  const tabSwitchCount = logs.filter((l) => l.event_type === "tab_switch").length;
  const fullscreenExitCount = logs.filter(
    (l) => l.event_type === "fullscreen_exit"
  ).length;
  const uniqueStudents = new Set(logs.map((l) => l.personal_code)).size;

  return (
    <AdminShell activePage="logs">
      {/* 요약 카드 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest rounded-xl shadow-sm p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-amber-600 text-[20px]">
              tab_unselected
            </span>
          </div>
          <div>
            <p className="text-xs text-on-surface-variant font-medium">탭 이동</p>
            <p className="text-2xl font-bold text-on-surface">{tabSwitchCount}</p>
          </div>
        </div>
        <div className="bg-surface-container-lowest rounded-xl shadow-sm p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-red-500 text-[20px]">
              fullscreen_exit
            </span>
          </div>
          <div>
            <p className="text-xs text-on-surface-variant font-medium">전체화면 이탈</p>
            <p className="text-2xl font-bold text-on-surface">{fullscreenExitCount}</p>
          </div>
        </div>
        <div className="bg-surface-container-lowest rounded-xl shadow-sm p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-sky-100 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-sky-600 text-[20px]">
              person_alert
            </span>
          </div>
          <div>
            <p className="text-xs text-on-surface-variant font-medium">위반 학생 수</p>
            <p className="text-2xl font-bold text-on-surface">{uniqueStudents}</p>
          </div>
        </div>
      </div>

      {/* 로그 테이블 */}
      <section className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="px-6 py-5 border-b border-outline-variant/15 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-bold flex items-center gap-2 flex-shrink-0">
            <span className="material-symbols-outlined text-primary">
              manage_search
            </span>
            보안 로그
          </h2>

          <div className="flex items-center gap-3 flex-wrap">
            {/* 이벤트 유형 필터 */}
            <div className="flex items-center gap-1 bg-surface-container-low rounded-full p-1 text-xs font-semibold">
              {(
                [
                  { key: "all", label: "전체" },
                  { key: "tab_switch", label: "탭 이동" },
                  { key: "fullscreen_exit", label: "전체화면 이탈" },
                ] as { key: EventFilter; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setEventFilter(opt.key)}
                  className={`px-3 py-1 rounded-full transition-colors ${
                    eventFilter === opt.key
                      ? "bg-primary text-white"
                      : "text-on-surface-variant hover:text-primary"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* 개인 코드 검색 */}
            <div className="relative">
              <span className="absolute inset-y-0 left-3 flex items-center text-outline">
                <span className="material-symbols-outlined text-[18px]">search</span>
              </span>
              <input
                className="pl-9 pr-3 py-2 bg-surface-container-low rounded-full text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 w-44"
                placeholder="개인 코드 검색..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>

            {/* 새로고침 */}
            <button
              onClick={load}
              className="p-2 text-on-surface-variant hover:text-primary transition-colors"
              title="새로고침"
            >
              <span className="material-symbols-outlined text-base">refresh</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-on-surface-variant text-sm gap-2">
            <span className="material-symbols-outlined animate-spin">
              progress_activity
            </span>
            불러오는 중...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant text-sm gap-2">
            <span className="material-symbols-outlined text-3xl opacity-30">
              gpp_maybe
            </span>
            보안 위반 기록이 없습니다.
          </div>
        ) : (
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left">
              <thead className="bg-surface-container-low text-[11px] uppercase tracking-wider font-bold text-on-surface-variant sticky top-0">
                <tr>
                  <th className="px-4 py-3">개인 코드</th>
                  <th className="px-4 py-3">이벤트 유형</th>
                  <th className="px-4 py-3">발생 시각</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3 font-mono text-sm font-bold">
                      {log.personal_code}
                    </td>
                    <td className="px-4 py-3">
                      {log.event_type === "tab_switch" ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                          <span className="material-symbols-outlined text-[14px]">
                            tab_unselected
                          </span>
                          탭 이동
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-600">
                          <span className="material-symbols-outlined text-[14px]">
                            fullscreen_exit
                          </span>
                          전체화면 이탈
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-on-surface-variant font-mono">
                      {new Date(log.occurred_at).toLocaleString("ko-KR", {
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="p-4 bg-slate-50/50 border-t border-outline-variant/10 text-xs text-on-surface-variant flex items-center justify-between">
          <span>총 {filtered.length}건</span>
          <span>
            탭 이동{" "}
            {filtered.filter((l) => l.event_type === "tab_switch").length}건 ·
            전체화면 이탈{" "}
            {filtered.filter((l) => l.event_type === "fullscreen_exit").length}건
          </span>
        </div>
      </section>
    </AdminShell>
  );
}
