// 체험판 가짜 데이터. 문제·코드·답안은 모두 체험판용으로 새로 만든 것이며
// 실제 시험 문제나 학생 자료는 들어 있지 않다.
// 개인 코드에는 실제 코드 생성기가 쓰지 않는 숫자 0과 1을 넣어 실제 코드와 겹칠 수 없게 했다.
import type { Exam, ExamCode, GradingCase, Problem, SecurityLog, Submission } from "@/types/exam";

export interface DemoSubmission extends Submission {
  is_final: boolean;
}

export interface DemoDB {
  exams: Exam[];
  problems: (Problem & { created_at: string })[];
  exam_codes: ExamCode[];
  submissions: DemoSubmission[];
  security_logs: SecurityLog[];
}

interface Answer {
  code: string;
  ok: boolean; // 채점 케이스를 모두 통과하는 답안인지
}

interface ProblemSeed {
  type: Problem["type"];
  title: string;
  description: string;
  initial_code: string;
  test_cases: { input: string; expected: string }[];
  grading_cases: GradingCase[];
  answers: Answer[];
}

export const PROBLEM_SEEDS: ProblemSeed[] = [
  {
    type: "problem_solving",
    title: "두 수의 합과 곱",
    description:
      "한 줄에 정수 두 개가 공백으로 구분되어 입력됩니다.<br/>두 수의 <b>합</b>과 <b>곱</b>을 공백으로 구분해 한 줄에 출력하세요.",
    initial_code: "a, b = map(int, input().split())\n\n# 여기에 코드를 작성하세요\n",
    test_cases: [
      { input: "3 5", expected: "8 15" },
      { input: "-2 7", expected: "5 -14" },
    ],
    grading_cases: [
      { input: "3 5", expected: "8 15" },
      { input: "-2 7", expected: "5 -14" },
      { input: "0 100", expected: "100 0" },
    ],
    answers: [
      { ok: true, code: "a, b = map(int, input().split())\nprint(a + b, a * b)\n" },
      { ok: true, code: "nums = input().split()\na = int(nums[0])\nb = int(nums[1])\nprint(f'{a + b} {a * b}')\n" },
      { ok: false, code: "a, b = input().split()\nprint(a + b, a * b)\n" },
      { ok: false, code: "a, b = map(int, input().split())\nprint(a + b)\nprint(a * b)\n" },
    ],
  },
  {
    type: "problem_solving",
    title: "짝수만 골라 출력하기",
    description:
      "여러 개의 정수가 한 줄에 공백으로 구분되어 입력됩니다.<br/>그중 <b>짝수만</b> 입력된 순서대로 공백으로 구분해 출력하세요. 짝수가 하나도 없으면 <b>없음</b>을 출력하세요.",
    initial_code: "nums = list(map(int, input().split()))\n\n# 여기에 코드를 작성하세요\n",
    test_cases: [
      { input: "1 2 3 4 5 6", expected: "2 4 6" },
      { input: "7 9 11", expected: "없음" },
    ],
    grading_cases: [
      { input: "1 2 3 4 5 6", expected: "2 4 6" },
      { input: "7 9 11", expected: "없음" },
      { input: "-4 0 3", expected: "-4 0" },
    ],
    answers: [
      { ok: true, code: "nums = list(map(int, input().split()))\nevens = [n for n in nums if n % 2 == 0]\nif evens:\n    print(*evens)\nelse:\n    print('없음')\n" },
      { ok: true, code: "nums = list(map(int, input().split()))\nresult = []\nfor n in nums:\n    if n % 2 == 0:\n        result.append(str(n))\nif len(result) == 0:\n    print('없음')\nelse:\n    print(' '.join(result))\n" },
      { ok: false, code: "nums = list(map(int, input().split()))\nfor n in nums:\n    if n % 2 == 0:\n        print(n, end=' ')\n" },
      { ok: false, code: "nums = list(map(int, input().split()))\nevens = [n for n in nums if n % 2 == 1]\nprint(*evens)\n" },
    ],
  },
  {
    type: "problem_solving",
    title: "모음의 개수 세기",
    description:
      "영어 문장이 한 줄로 입력됩니다.<br/>문장에 들어 있는 <b>모음(a, e, i, o, u)의 개수</b>를 출력하세요. 대문자와 소문자를 모두 셉니다.",
    initial_code: "sentence = input()\n\n# 여기에 코드를 작성하세요\n",
    test_cases: [
      { input: "Hello World", expected: "3" },
      { input: "Python", expected: "1" },
    ],
    grading_cases: [
      { input: "Hello World", expected: "3" },
      { input: "Python", expected: "1" },
      { input: "AEIOU rhythm", expected: "5" },
    ],
    answers: [
      { ok: true, code: "sentence = input().lower()\ncount = 0\nfor ch in sentence:\n    if ch in 'aeiou':\n        count += 1\nprint(count)\n" },
      { ok: true, code: "print(sum(ch in 'aeiouAEIOU' for ch in input()))\n" },
      { ok: false, code: "sentence = input()\ncount = 0\nfor ch in sentence:\n    if ch in 'aeiou':\n        count += 1\nprint(count)\n" },
      { ok: false, code: "sentence = input()\ncount = 0\nfor ch in sentence\n    if ch in 'aeiou':\n        count += 1\nprint(count)\n" },
    ],
  },
  {
    type: "bug_fix",
    title: "[버그 수정] 가장 큰 수 찾기",
    description:
      "한 줄에 입력된 정수 중 <b>가장 큰 수</b>를 출력하는 프로그램입니다.<br/>대부분 잘 동작하지만, <b>모든 수가 음수일 때</b> 잘못된 값이 나옵니다. 버그를 찾아 수정하세요.",
    initial_code:
      "nums = list(map(int, input().split()))\n\nbiggest = 0\nfor n in nums:\n    if n > biggest:\n        biggest = n\n\nprint(biggest)\n",
    test_cases: [
      { input: "3 9 2", expected: "9" },
      { input: "-5 -2 -8", expected: "-2" },
    ],
    grading_cases: [
      { input: "3 9 2", expected: "9" },
      { input: "-5 -2 -8", expected: "-2" },
      { input: "-7", expected: "-7" },
    ],
    answers: [
      { ok: true, code: "nums = list(map(int, input().split()))\n\nbiggest = nums[0]\nfor n in nums:\n    if n > biggest:\n        biggest = n\n\nprint(biggest)\n" },
      { ok: true, code: "nums = list(map(int, input().split()))\nprint(max(nums))\n" },
      { ok: false, code: "nums = list(map(int, input().split()))\n\nbiggest = 0\nfor n in nums:\n    if n > biggest:\n        biggest = n\n\nprint(biggest)\n" },
      { ok: false, code: "nums = list(map(int, input().split()))\n\nbiggest = 0\nfor n in nums:\n    if n < biggest:\n        biggest = n\n\nprint(biggest)\n" },
    ],
  },
];

const PREFIX = ["연습", "가", "나", "다", "라", "마"];
const MIN = 60_000;
const DAY = 24 * 60 * MIN;

const examId = (cls: number) => `demo-exam-${cls}`;
const pad = (n: number, len: number) => String(n).padStart(len, "0");
export const personalCode = (cls: number, n: number) => `${PREFIX[cls]}-D${cls}${pad(n, 2)}`;

// [반, 학생 수, 제출한 학생 수, 채점 완료 여부, 제출 시점(지금부터 며칠 전)]
const CLASSES: [number, number, number, boolean, number][] = [
  [0, 10, 0, false, 0], // 연습용 — 체험하는 사람이 직접 풀어 본다
  [1, 12, 12, true, 2], // 채점까지 끝난 반
  [2, 12, 10, false, 1], // 자동 채점을 눌러 볼 수 있는 반
  [3, 12, 5, false, 0], // 지금 시험 중인 반
  [4, 12, 0, false, 0],
  [5, 12, 0, false, 0],
];

export function createSeed(now: number): DemoDB {
  const iso = (t: number) => new Date(t).toISOString();
  const db: DemoDB = { exams: [], problems: [], exam_codes: [], submissions: [], security_logs: [] };

  for (const [cls, total, submitted, graded, daysAgo] of CLASSES) {
    db.exams.push({
      id: examId(cls),
      class_number: cls,
      is_open: cls === 0 || cls === 3,
      created_at: iso(now - 7 * DAY + cls * MIN),
    });

    PROBLEM_SEEDS.forEach((p, i) => {
      db.problems.push({
        id: `demo-problem-${cls}-${i + 1}`,
        exam_id: examId(cls),
        type: p.type,
        title: p.title,
        description: p.description,
        initial_code: p.initial_code,
        test_cases: p.test_cases,
        grading_cases: p.grading_cases,
        order_index: i + 1,
        // 최근에 만든 순으로 보여 주는 화면에서 1번 문제가 맨 위에 오도록 한다
        created_at: iso(now - 7 * DAY - (cls * 10 + i) * MIN),
      });
    });

    for (let n = 1; n <= total; n++) {
      db.exam_codes.push({
        id: `demo-code-${cls}-${n}`,
        exam_id: examId(cls),
        exam_code: `PYDEMO0${cls}`,
        personal_code: personalCode(cls, n),
        is_used: false,
      });
      if (n > submitted) continue;

      const submittedAt = now - daysAgo * DAY - (submitted - n + 1) * 2 * MIN;
      PROBLEM_SEEDS.forEach((p, i) => {
        const answer = p.answers[(n * 7 + i * 3 + cls * 5 + n * i) % p.answers.length];
        db.submissions.push({
          id: `demo-sub-${cls}-${n}-${i + 1}`,
          exam_id: examId(cls),
          personal_code: personalCode(cls, n),
          problem_id: `demo-problem-${cls}-${i + 1}`,
          code: answer.code,
          score: graded ? (answer.ok ? 1 : 0) : null,
          is_score_public: false,
          is_final: true,
          submitted_at: iso(submittedAt),
        });
      });
    }
  }

  const logs: [number, number, SecurityLog["event_type"], number][] = [
    [3, 2, "tab_switch", 6 * MIN],
    [3, 4, "fullscreen_exit", 11 * MIN],
    [3, 2, "tab_switch", 14 * MIN],
    [2, 7, "fullscreen_exit", DAY + 30 * MIN],
    [2, 3, "tab_switch", DAY + 34 * MIN],
    [1, 9, "tab_switch", 2 * DAY + 40 * MIN],
  ];
  logs.forEach(([cls, n, event_type, ago], i) =>
    db.security_logs.push({
      id: `demo-log-${i + 1}`,
      personal_code: personalCode(cls, n),
      event_type,
      occurred_at: iso(now - ago),
    })
  );

  return db;
}
