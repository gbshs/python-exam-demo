// 서버 DB 대신 쓰는 저장소. 방문자의 브라우저(localStorage)에만 저장되고 밖으로 나가지 않는다.
// 학생 화면과 관리자 화면을 다른 탭에서 열어도 같은 데이터를 보도록 매번 새로 읽는다.
import { createSeed, type DemoDB } from "./demoSeed";

const KEY = "python-exam-demo:v1";
let memory: DemoDB | null = null; // 저장이 막힌 브라우저에서만 쓰는 예비 공간

export function readDB(): DemoDB {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DemoDB;
  } catch {
    // 저장된 값이 깨졌거나 저장소가 막혔으면 새로 만든다
  }
  const db = createSeed(Date.now());
  saveDB(db);
  return db;
}

function saveDB(db: DemoDB): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
    memory = null;
  } catch {
    memory = db;
  }
}

/** 데이터를 읽어 고친 뒤 저장한다. */
export function updateDB<T>(change: (db: DemoDB) => T): T {
  const db = readDB();
  const result = change(db);
  saveDB(db);
  return result;
}

/** 모든 변경을 지우고 처음 상태로 되돌린다. */
export function resetDemo(): void {
  memory = null;
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem("exam-session");
  } catch {
    // 저장소가 막혀 있으면 지울 것도 없다
  }
}

export const newId = (): string =>
  `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
