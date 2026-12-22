"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { logSecurityEvent } from "@/lib/services";

export interface SecurityViolation {
  type: "fullscreen_exit" | "tab_switch";
  count: number;
  message: string;
}

export function useSecurityGuard(personalCode: string, enabled: boolean = true) {
  const [violation, setViolation] = useState<SecurityViolation | null>(null);
  const [fullscreenCount, setFullscreenCount] = useState(0);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const isFullscreenRef = useRef(false);

  const requestFullscreen = useCallback(async () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
        isFullscreenRef.current = true;
      } catch {
        // 사용자가 거부하거나 지원 안 되는 환경
      }
    }
  }, []);

  const dismissViolation = useCallback(() => {
    setViolation(null);
    requestFullscreen();
  }, [requestFullscreen]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    // 전체화면 요청
    requestFullscreen();

    const handleFullscreenChange = () => {
      const isFull = !!document.fullscreenElement;
      if (!isFull && isFullscreenRef.current) {
        // 전체화면 이탈
        isFullscreenRef.current = false;
        setFullscreenCount((prev) => {
          const next = prev + 1;
          setViolation({
            type: "fullscreen_exit",
            count: next,
            message: "전체화면을 벗어났습니다.\n시험 중 전체화면을 유지해야 합니다.",
          });
          if (personalCode) logSecurityEvent(personalCode, "fullscreen_exit");
          return next;
        });
      } else if (isFull) {
        isFullscreenRef.current = true;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchCount((prev) => {
          const next = prev + 1;
          setViolation({
            type: "tab_switch",
            count: next,
            message: "다른 탭 또는 창으로 이동했습니다.\n시험 중 이 창을 벗어나면 안 됩니다.",
          });
          if (personalCode) logSecurityEvent(personalCode, "tab_switch");
          return next;
        });
      }
    };

    const handleCopy = (e: ClipboardEvent) => e.preventDefault();
    const handlePaste = (e: ClipboardEvent) => e.preventDefault();
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && ["c", "v", "a", "x"].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("copy", handleCopy);
    document.addEventListener("paste", handlePaste);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("paste", handlePaste);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [enabled, personalCode, requestFullscreen]);

  return { violation, fullscreenCount, tabSwitchCount, dismissViolation, requestFullscreen };
}
