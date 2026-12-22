"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import {
  fetchSubmissions,
  fetchSecurityLogs,
  fetchAllExams,
  toggleExamOpen,
} from "@/lib/services";
import type { Submission, SecurityLog, Exam } from "@/types/exam";

const POLL_INTERVAL = 5000;

const CLASS_LABELS: Record<number, string> = {
  0: "연습용",
  1: "1반", 2: "2반", 3: "3반", 4: "4반", 5: "5반",
};

export default function AdminPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>([]);
  const [toggling, setToggling] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "security">("dashboard");

  // 데이터 폴링
  const refresh = useCallback(async () => {
    const [examList, subs, logs] = await Promise.all([
      fetchAllExams(),
      fetchSubmissions(),
      fetchSecurityLogs(),
    ]);
    setExams(examList);
    setSubmissions(subs);
    setSecurityLogs(logs);
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, POLL_INTERVAL);
    return () => clearInterval(id);
  }, [refresh]);

  const handleToggleExam = async (exam: Exam) => {
    setToggling(exam.id);
    const next = !exam.is_open;
    await toggleExamOpen(exam.id, next);
    setExams((prev) =>
      prev.map((e) => (e.id === exam.id ? { ...e, is_open: next } : e))
    );
    setToggling(null);
  };

  const openCount = exams.filter((e) => e.is_open).length;
  const submittedCount = submissions.length;

  return (
    <AdminShell activePage="dashboard">
      <div className="space-y-8">
        {/* 요약 카드 */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "등록된 시험", value: exams.length, icon: "assignment", color: "text-primary", bg: "bg-primary/10" },
            { label: "진행 중인 시험", value: openCount, icon: "play_circle", color: "text-emerald-600", bg: "bg-emerald-50" },
            { label: "총 제출 수", value: submittedCount, icon: "fact_check", color: "text-sky-600", bg: "bg-sky-50" },
            { label: "보안 위반", value: securityLogs.length, icon: "gpp_maybe", color: "text-error", bg: "bg-error/10" },
          ].map((card) => (
            <div key={card.label} className="bg-surface-container-lowest rounded-xl p-5 shadow-sm">
              <div className={`w-10 h-10 ${card.bg} rounded-lg flex items-center justify-center mb-3`}>
                <span className={`material-symbols-outlined ${card.color}`}>{card.icon}</span>
              </div>
              <p className="text-2xl font-bold">{card.value}</p>
              <p className="text-xs text-on-surface-variant mt-1">{card.label}</p>
            </div>
          ))}
        </section>

        {/* 탭 */}
        <div className="flex gap-2 border-b border-outline-variant/15">
          {[
            { key: "dashboard", label: "반별 시험 관리" },
            { key: "security", label: `보안 로그 ${securityLogs.length > 0 ? `(${securityLogs.length})` : ""}` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as "dashboard" | "security")}
              className={`px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === tab.key
                  ? "text-primary border-b-2 border-primary"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 반별 시험 관리 탭 */}
        {activeTab === "dashboard" && (
          <section className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-outline-variant/15 flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">class</span>
                반별 시험 배포 현황
              </h2>
              <button
                onClick={refresh}
                className="p-2 text-on-surface-variant hover:text-primary transition-colors"
                title="새로고침"
              >
                <span className="material-symbols-outlined text-base">refresh</span>
              </button>
            </div>

            {exams.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant text-sm gap-3">
                <span className="material-symbols-outlined text-4xl opacity-30">assignment</span>
                <p>등록된 시험이 없습니다.</p>
                <p className="text-xs">문제 관리 페이지에서 문제를 등록하면 시험이 자동 생성됩니다.</p>
                <Link
                  href="/admin/exams"
                  className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-full text-xs font-bold hover:bg-primary/20 transition-all"
                >
                  <span className="material-symbols-outlined text-sm">add</span>
                  문제 등록하러 가기
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-surface-container-low text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">
                    <tr>
                      <th className="px-6 py-4">반</th>
                      <th className="px-6 py-4">시험 ID</th>
                      <th className="px-6 py-4">상태</th>
                      <th className="px-6 py-4">제출 수</th>
                      <th className="px-6 py-4 text-right">제어</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {exams.map((exam) => {
                      const examSubmissions = submissions.filter((s) => s.exam_id === exam.id);
                      return (
                        <tr key={exam.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1.5 text-xs font-bold rounded-full ${exam.class_number === 0 ? "bg-tertiary-container text-on-tertiary-container" : "bg-primary-container text-on-primary-container"}`}>
                              {CLASS_LABELS[exam.class_number] ?? `${exam.class_number}반`}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-mono text-xs text-on-surface-variant">
                            {exam.id.slice(0, 8)}...
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${exam.is_open ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`}></span>
                              <span className={`text-xs font-bold ${exam.is_open ? "text-emerald-600" : "text-on-surface-variant"}`}>
                                {exam.is_open ? "진행 중" : "종료"}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold">
                            {examSubmissions.length}건
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => handleToggleExam(exam)}
                              disabled={toggling === exam.id}
                              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95 ml-auto disabled:opacity-50 ${
                                exam.is_open
                                  ? "bg-error/10 text-error hover:bg-error/20"
                                  : "bg-primary/10 text-primary hover:bg-primary/20"
                              }`}
                            >
                              {toggling === exam.id ? (
                                <span className="material-symbols-outlined text-sm animate-spin">progress_activity</span>
                              ) : (
                                <span className="material-symbols-outlined text-sm">
                                  {exam.is_open ? "stop_circle" : "play_circle"}
                                </span>
                              )}
                              {exam.is_open ? "시험 종료" : "시험 시작"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* 보안 로그 탭 */}
        {activeTab === "security" && (
          <section className="bg-surface-container-lowest rounded-xl overflow-hidden shadow-sm">
            <div className="px-6 py-5 border-b border-outline-variant/15 flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-error">gpp_maybe</span>
                탭 이동 / 전체화면 이탈 로그
              </h2>
              <span className="text-xs text-on-surface-variant">{securityLogs.length}건</span>
            </div>
            {securityLogs.length === 0 ? (
              <div className="px-6 py-12 text-center text-on-surface-variant text-sm">
                보안 위반 기록이 없습니다.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-surface-container-low text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">
                    <tr>
                      <th className="px-6 py-4">개인 코드</th>
                      <th className="px-6 py-4">유형</th>
                      <th className="px-6 py-4">발생 시각</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {securityLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-mono text-sm font-bold">{log.personal_code}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 text-[10px] font-bold rounded-full ${log.event_type === "tab_switch" ? "bg-amber-100 text-amber-700" : "bg-error/10 text-error"}`}>
                            {log.event_type === "tab_switch" ? "탭 이동" : "전체화면 이탈"}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-on-surface-variant font-mono">
                          {new Date(log.occurred_at).toLocaleTimeString("ko-KR")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* 최근 제출 현황 */}
        {activeTab === "dashboard" && submissions.length > 0 && (
          <section className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-outline-variant/15">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">fact_check</span>
                최근 제출 현황
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-surface-container-low text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">
                  <tr>
                    <th className="px-6 py-4">개인 코드</th>
                    <th className="px-6 py-4">제출 시각</th>
                    <th className="px-6 py-4">점수</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {submissions.slice(0, 10).map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-mono text-sm font-bold">{sub.personal_code}</td>
                      <td className="px-6 py-4 text-xs text-on-surface-variant font-mono">
                        {new Date(sub.submitted_at).toLocaleString("ko-KR")}
                      </td>
                      <td className="px-6 py-4">
                        {sub.score !== null && sub.score !== undefined ? (
                          <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full">
                            {sub.score}점
                          </span>
                        ) : (
                          <span className="text-xs text-on-surface-variant">미채점</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {submissions.length > 10 && (
              <div className="px-6 py-3 text-xs text-on-surface-variant border-t border-outline-variant/10">
                전체 {submissions.length}건 중 최근 10건 표시 •{" "}
                <Link href="/admin/grading" className="text-primary font-bold hover:underline">채점 페이지에서 전체 보기</Link>
              </div>
            )}
          </section>
        )}
      </div>
    </AdminShell>
  );
}
