"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { withBase } from "@/lib/basePath";

interface RunResult {
  stdout: string;
  hasError: boolean;
  errorMsg: string;
}

const TIMEOUT_MS = 10000;

export function usePyodide() {
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const readyRef = useRef(false);
  // 동시 초기화 방지 — 같은 Promise 재사용
  const initPromiseRef = useRef<Promise<boolean> | null>(null);

  const spawnWorker = useCallback((): Promise<boolean> => {
    if (typeof window === "undefined") return Promise.resolve(false);

    // 이미 초기화 진행 중이면 동일한 Promise 반환
    if (initPromiseRef.current) return initPromiseRef.current;

    // 기존 Worker 정리
    workerRef.current?.terminate();
    workerRef.current = null;
    readyRef.current = false;
    setIsReady(false);
    setIsLoading(true);

    const promise = new Promise<boolean>((resolve) => {
      let settled = false;

      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        initPromiseRef.current = null;
        setIsLoading(false);
        if (!ok) {
          workerRef.current?.terminate();
          workerRef.current = null;
        }
        resolve(ok);
      };

      let worker: Worker;
      try {
        worker = new Worker(withBase("/pyodide-worker.js"));
      } catch (err) {
        console.error("[usePyodide] Worker 생성 실패:", err);
        done(false);
        return;
      }

      workerRef.current = worker;

      worker.onmessage = (e: MessageEvent) => {
        if (e.data.type === "ready") {
          readyRef.current = true;
          setIsReady(true);
          done(true);
        } else if (e.data.type === "error") {
          console.error("[usePyodide] init 오류:", e.data.message);
          done(false);
        }
      };

      worker.onerror = (e: ErrorEvent) => {
        console.error("[usePyodide] worker onerror:", e.message);
        done(false);
      };

      worker.postMessage({ type: "init" });
    });

    initPromiseRef.current = promise;
    return promise;
  }, []);

  const ensurePyodide = useCallback(async (): Promise<boolean> => {
    if (readyRef.current && workerRef.current) return true;
    return spawnWorker();
  }, [spawnWorker]);

  const runCode = useCallback(
    async (userCode: string, userInput: string = "") => {
      setIsRunning(true);
      setResult(null);

      // Worker가 없거나 준비 안 됐으면 초기화 대기
      if (!readyRef.current || !workerRef.current) {
        const ok = await spawnWorker();
        if (!ok) {
          setResult({
            stdout: "",
            hasError: true,
            errorMsg: "파이썬 실행 환경을 로드하지 못했습니다.",
          });
          setIsRunning(false);
          return;
        }
      }

      const worker = workerRef.current!;

      await new Promise<void>((resolve) => {
        let done = false;

        const finish = (res: RunResult) => {
          if (done) return;
          done = true;
          clearTimeout(tid);
          setResult(res);
          setIsRunning(false);
          resolve();
        };

        // 5초 후 Worker 강제 종료 → 무한루프 완전 중단
        const tid = setTimeout(() => {
          if (done) return;
          worker.terminate();          // 별도 스레드 강제 종료
          workerRef.current = null;
          readyRef.current = false;
          setIsReady(false);
          finish({ stdout: "", hasError: true, errorMsg: "실행 시간 초과 (10초): 코드를 수정하세요"});
        }, TIMEOUT_MS);

        worker.onmessage = (e: MessageEvent) => {
          if (e.data.type === "result") {
            finish(e.data.data as RunResult);
          } else if (e.data.type === "error") {
            finish({ stdout: "", hasError: true, errorMsg: e.data.message });
          }
        };

        worker.onerror = (e: ErrorEvent) => {
          finish({
            stdout: "",
            hasError: true,
            errorMsg: e.message || "실행 중 오류가 발생했습니다.",
          });
        };

        worker.postMessage({ type: "run", code: userCode, input: userInput });
      });
    },
    [spawnWorker]
  );

  // 언마운트 시 Worker 완전 정리 (React Strict Mode 이중 마운트 포함)
  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      readyRef.current = false;
      initPromiseRef.current = null; // 진행 중인 초기화 Promise도 버림
    };
  }, []);

  return { isLoading, isReady, isRunning, result, runCode, ensurePyodide };
}
