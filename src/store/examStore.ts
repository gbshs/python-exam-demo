import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Problem } from "@/types/exam";

interface ExamSession {
  examCode: string;
  personalCode: string;
  examId: string;
  problems: Problem[];
  currentProblemIndex: number;
  codes: Record<string, string>;
  startedAt: number;
  submittedAt: string;
  isSubmitted: boolean;
}

interface ExamStore extends ExamSession {
  setSession: (examCode: string, personalCode: string, examId: string) => void;
  setProblems: (problems: Problem[]) => void;
  setCode: (problemId: string, code: string) => void;
  setCurrentProblem: (index: number) => void;
  markSubmitted: () => void;
  reset: () => void;
}

const initialState: ExamSession = {
  examCode: "",
  personalCode: "",
  examId: "",
  problems: [],
  currentProblemIndex: 0,
  codes: {},
  startedAt: 0,
  submittedAt: "",
  isSubmitted: false,
};

export const useExamStore = create<ExamStore>()(
  persist(
    (set, get) => ({
      ...initialState,
      setSession: (examCode, personalCode, examId) =>
        set({ examCode, personalCode, examId, startedAt: Date.now() }),
      setProblems: (problems) => {
        const codes: Record<string, string> = {};
        problems.forEach((p) => {
          codes[p.id] = get().codes[p.id] ?? p.initial_code;
        });
        set({ problems, codes });
      },
      setCode: (problemId, code) =>
        set((s) => ({ codes: { ...s.codes, [problemId]: code } })),
      setCurrentProblem: (index) => set({ currentProblemIndex: index }),
      markSubmitted: () =>
        set({
          isSubmitted: true,
          submittedAt: new Date().toLocaleTimeString("ko-KR", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          }),
        }),
      reset: () => set(initialState),
    }),
    {
      name: "exam-session",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
