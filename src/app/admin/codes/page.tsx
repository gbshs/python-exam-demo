"use client";

import { useState } from "react";
import AdminShell from "@/components/AdminShell";
import { fetchOrCreateExam, saveExamCodes, fetchExamCodesByExam, fetchAllExams } from "@/lib/services";
import type { ExamCode } from "@/types/exam";

const CLASS_LABELS: Record<number, string> = {
  0: "연습용",
  1: "1반",
  2: "2반",
  3: "3반",
  4: "4반",
  5: "5반",
};

const PERSONAL_CODE_PREFIX: Record<number, string> = {
  0: "연습",
  1: "가",
  2: "나",
  3: "다",
  4: "라",
  5: "마",
};

interface GeneratedGroup {
  classNum: number;
  examId: string;
  examCode: string;
  personalCodes: string[];
}

function makeCode(len = 8): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: len }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
}

function makePersonalCode(prefix: string): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rand = Array.from({ length: 4 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
  return `${prefix}-${rand}`;
}

export default function CodesPage() {
  const [activeTab, setActiveTab] = useState<"create" | "view">("create");

  // 생성 탭 상태
  const [counts, setCounts] = useState<Record<number, string>>({
    0: "5",
    1: "21",
    2: "21",
    3: "21",
    4: "22",
    5: "21",
  });
  const [groups, setGroups] = useState<GeneratedGroup[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  // 조회 탭 상태
  const [viewGroups, setViewGroups] = useState<GeneratedGroup[]>([]);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewLoaded, setViewLoaded] = useState(false);

  const handleGenerate = async () => {
    setGenerating(true);
    setSaveMsg("");
    try {
      const result: GeneratedGroup[] = [];
      for (const classNum of [0, 1, 2, 3, 4, 5]) {
        const cnt = parseInt(counts[classNum] ?? "0", 10);
        if (!cnt || cnt <= 0) continue;
        const exam = await fetchOrCreateExam(classNum);
        if (!exam) continue;
        const examCode = makeCode(8);
        const prefix = PERSONAL_CODE_PREFIX[classNum];
        const usedCodes = new Set<string>();
        const personalCodes: string[] = [];
        while (personalCodes.length < cnt) {
          const code = makePersonalCode(prefix);
          if (!usedCodes.has(code)) {
            usedCodes.add(code);
            personalCodes.push(code);
          }
        }
        result.push({ classNum, examId: exam.id, examCode, personalCodes });
      }
      setGroups(result);
      setShowPreview(true);
    } catch {
      setSaveMsg("생성에 실패했습니다.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg("");
    try {
      for (const group of groups) {
        const codes: Omit<ExamCode, "id" | "created_at">[] = group.personalCodes.map(
          (pc) => ({
            exam_id: group.examId,
            exam_code: group.examCode,
            personal_code: pc,
            is_used: false,
          })
        );
        await saveExamCodes(codes);
      }
      setSaveMsg(`✓ ${groups.reduce((s, g) => s + g.personalCodes.length, 0)}개 코드 저장 완료`);
    } catch {
      setSaveMsg("저장에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const handleLoadView = async () => {
    setViewLoading(true);
    try {
      const exams = await fetchAllExams();
      const result: GeneratedGroup[] = [];
      for (const exam of exams) {
        const codes = await fetchExamCodesByExam(exam.id);
        if (!codes.length) continue;
        const byExamCode: Record<string, string[]> = {};
        for (const c of codes) {
          if (!byExamCode[c.exam_code]) byExamCode[c.exam_code] = [];
          byExamCode[c.exam_code].push(c.personal_code);
        }
        const examCode = Object.keys(byExamCode)[0];
        result.push({
          classNum: exam.class_number,
          examId: exam.id,
          examCode,
          personalCodes: byExamCode[examCode],
        });
      }
      setViewGroups(result);
      setViewLoaded(true);
    } catch {
      // 실패시 빈 배열
    } finally {
      setViewLoading(false);
    }
  };

  const handlePrint = () => window.print();
  const totalCodes = groups.reduce((s, g) => s + g.personalCodes.length, 0);

  const renderCodeGrid = (g: GeneratedGroup) => (
    <section key={g.classNum} className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-outline-variant/15 flex items-center justify-between">
        <h3 className="font-bold flex items-center gap-3">
          <span className={`px-3 py-1 text-xs font-bold rounded-full ${g.classNum === 0 ? "bg-tertiary-container text-on-tertiary-container" : "bg-primary-container text-on-primary-container"}`}>
            {CLASS_LABELS[g.classNum]}
          </span>
          <span className="font-mono text-sm text-on-surface-variant">
            시험 코드: <strong className="text-primary">{g.examCode}</strong>
          </span>
        </h3>
        <span className="text-xs text-on-surface-variant">{g.personalCodes.length}명</span>
      </div>
      <div className="p-4">
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
          {g.personalCodes.map((pc) => (
            <div key={pc} className="px-2 py-2 bg-surface-container-low rounded-lg text-center">
              <p className="text-[10px] text-on-surface-variant font-mono">{g.examCode}</p>
              <p className="text-xs font-bold font-mono mt-0.5">{pc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  return (
    <AdminShell activePage="codes">
      {/* 탭 */}
      <div className="print:hidden flex gap-2 border-b border-outline-variant/20 mb-6">
        <button
          onClick={() => setActiveTab("create")}
          className={`px-5 py-2.5 text-sm font-bold rounded-t-lg transition-colors ${activeTab === "create" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-primary"}`}
        >
          코드 생성
        </button>
        <button
          onClick={() => { setActiveTab("view"); if (!viewLoaded) handleLoadView(); }}
          className={`px-5 py-2.5 text-sm font-bold rounded-t-lg transition-colors ${activeTab === "view" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-primary"}`}
        >
          코드 조회
        </button>
      </div>

      {/* 생성 탭 */}
      {activeTab === "create" && (
        <div className="print:hidden">
          {!showPreview ? (
            <section className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-outline-variant/15">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">key</span>
                  코드 생성 설정
                </h2>
              </div>
              <div className="p-6">
                <table className="w-full text-left">
                  <thead className="bg-surface-container-low text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">
                    <tr>
                      <th className="px-6 py-4 w-32">구분</th>
                      <th className="px-6 py-4">학생 수</th>
                      <th className="px-6 py-4 text-on-surface-variant/50">비고</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {[1, 2, 3, 4, 5, 0].map((classNum) => (
                      <tr key={classNum} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 text-xs font-bold rounded-full ${classNum === 0 ? "bg-tertiary-container text-on-tertiary-container" : "bg-primary-container text-on-primary-container"}`}>
                            {CLASS_LABELS[classNum]}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={counts[classNum] ?? ""}
                            onChange={(e) => setCounts((prev) => ({ ...prev, [classNum]: e.target.value }))}
                            className="w-24 px-3 py-2 bg-surface-container-low rounded-lg text-sm font-mono text-center focus:outline-none focus:ring-2 focus:ring-primary/30"
                          />
                          <span className="ml-2 text-xs text-on-surface-variant">명</span>
                        </td>
                        <td className="px-6 py-4 text-xs text-on-surface-variant">
                          {classNum === 0 ? "시험 전 연습용" : "시험용 코드 1개 자동 생성"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-6 flex items-center justify-between">
                  <p className="text-sm text-on-surface-variant">
                    총 {[0,1,2,3,4,5].map((n) => parseInt(counts[n] ?? "0", 10) || 0).reduce((a, b) => a + b, 0)}명의 개인 코드가 생성됩니다.
                  </p>
                  <button
                    onClick={handleGenerate}
                    disabled={generating}
                    className="py-3 px-8 bg-gradient-to-br from-primary to-primary-fixed text-on-primary font-bold rounded-full shadow-sm hover:opacity-90 active:scale-[0.98] transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {generating ? (
                      <><span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>생성 중...</>
                    ) : (
                      <><span className="material-symbols-outlined">auto_awesome</span>코드 생성</>
                    )}
                  </button>
                </div>
                {saveMsg && <p className="mt-3 text-xs text-error">{saveMsg}</p>}
              </div>
            </section>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => { setShowPreview(false); setSaveMsg(""); }}
                  className="flex items-center gap-2 text-sm text-on-surface-variant hover:text-primary transition-colors font-medium"
                >
                  <span className="material-symbols-outlined text-base">arrow_back</span>
                  설정으로 돌아가기
                </button>
                <div className="flex items-center gap-3">
                  {saveMsg && (
                    <span className={`text-xs font-bold ${saveMsg.startsWith("✓") ? "text-emerald-600" : "text-error"}`}>
                      {saveMsg}
                    </span>
                  )}
                  <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2 bg-surface-container-high text-primary rounded-full text-xs font-bold hover:bg-surface-container-highest transition-all print:hidden">
                    <span className="material-symbols-outlined text-sm">print</span>인쇄
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-primary to-primary-fixed text-on-primary rounded-full text-xs font-bold hover:opacity-90 transition-all disabled:opacity-50 print:hidden"
                  >
                    {saving ? (
                      <><span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>저장 중...</>
                    ) : (
                      <><span className="material-symbols-outlined text-sm">save</span>DB 저장 ({totalCodes}개)</>
                    )}
                  </button>
                </div>
              </div>
              {groups.map(renderCodeGrid)}
            </>
          )}
        </div>
      )}

      {/* 조회 탭 */}
      {activeTab === "view" && (
        <div className="print:hidden">
          {viewLoading ? (
            <div className="flex items-center justify-center py-20 text-on-surface-variant">
              <span className="material-symbols-outlined animate-spin mr-2">progress_activity</span>
              코드 불러오는 중...
            </div>
          ) : viewGroups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant gap-4">
              <span className="material-symbols-outlined text-4xl">key_off</span>
              <p>저장된 코드가 없습니다.</p>
              <button
                onClick={handleLoadView}
                className="px-4 py-2 bg-primary text-on-primary rounded-full text-sm font-bold"
              >
                다시 불러오기
              </button>
            </div>
          ) : (
            <>
              <div className="flex justify-between items-center mb-4">
                <p className="text-sm text-on-surface-variant">총 {viewGroups.reduce((s, g) => s + g.personalCodes.length, 0)}개 코드</p>
                <div className="flex gap-2">
                  <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2 bg-surface-container-high text-primary rounded-full text-xs font-bold print:hidden">
                    <span className="material-symbols-outlined text-sm">print</span>인쇄
                  </button>
                  <button onClick={handleLoadView} className="flex items-center gap-2 px-4 py-2 bg-surface-container-high text-primary rounded-full text-xs font-bold print:hidden">
                    <span className="material-symbols-outlined text-sm">refresh</span>새로고침
                  </button>
                </div>
              </div>
              {viewGroups.map(renderCodeGrid)}
            </>
          )}
        </div>
      )}

      {/* 인쇄용 */}
      <div className="hidden print:block">
        {(activeTab === "create" ? groups : viewGroups).filter((g) => g.classNum !== 0).map((group) => (
          <div key={group.classNum} style={{ pageBreakAfter: "always", marginBottom: "32px" }}>
            <h2 style={{ fontSize: "18px", fontWeight: "bold", marginBottom: "8px" }}>
              {CLASS_LABELS[group.classNum]} — 시험 코드: {group.examCode}
            </h2>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ border: "1px solid #999", padding: "6px 10px", textAlign: "center", width: "60px" }}>번호</th>
                  <th style={{ border: "1px solid #999", padding: "6px 10px", textAlign: "left" }}>개인 코드</th>
                </tr>
              </thead>
              <tbody>
                {group.personalCodes.map((pc, i) => (
                  <tr key={pc}>
                    <td style={{ border: "1px solid #999", padding: "6px 10px", textAlign: "center" }}>{i + 1}</td>
                    <td style={{ border: "1px solid #999", padding: "6px 10px", fontFamily: "monospace", fontWeight: "bold" }}>{pc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
