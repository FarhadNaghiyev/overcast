"use client";

import dynamic from "next/dynamic";
import { useCallback, useId, useRef, useState } from "react";
import { SiriAiOrb, type SiriOrbState } from "./SiriAiOrb";

const LazyChatbotPanel = dynamic(
  () => import("./ChatbotPanel").then((mod) => mod.ChatbotPanel),
  { ssr: false }
);

export interface ChatbotLauncherProps {
  userName: string;
  activeOrganizationId: string | null;
  activeOrganizationName: string | null;
  scanCount: number;
  totalMonthlySavings: number;
  focusedScanId?: string | null;
  focusedScanFileName?: string | null;
}

/**
 * Client boundary for the floating Siri-style AI FinOps orb.
 * Defers loading the chat dialog JS until the user first opens it.
 */
export function ChatbotLauncher({
  userName,
  activeOrganizationId,
  activeOrganizationName,
  scanCount,
  totalMonthlySavings,
  focusedScanId = null,
  focusedScanFileName = null,
}: ChatbotLauncherProps) {
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [panelOrbState, setPanelOrbState] = useState<SiriOrbState>("idle");

  const handleClose = useCallback(() => {
    setIsOpen(false);
    // Restore focus to the launcher orb when closing via Esc or Close button.
    setTimeout(() => {
      buttonRef.current?.focus();
    }, 0);
  }, []);

  const handleToggle = () => {
    if (!hasOpened) {
      setHasOpened(true);
    }
    setIsOpen((prev) => !prev);
  };

  const launcherOrbState: SiriOrbState =
    panelOrbState === "thinking" || panelOrbState === "responding"
      ? panelOrbState
      : isHovered || isOpen
        ? "hover"
        : "idle";

  return (
    <>
      {hasOpened && (
        <LazyChatbotPanel
          isOpen={isOpen}
          onClose={handleClose}
          panelId={panelId}
          userName={userName}
          activeOrganizationId={activeOrganizationId}
          activeOrganizationName={activeOrganizationName}
          scanCount={scanCount}
          totalMonthlySavings={totalMonthlySavings}
          focusedScanId={focusedScanId}
          focusedScanFileName={focusedScanFileName}
          onOrbStateChange={setPanelOrbState}
        />
      )}

      <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 flex items-center gap-3">
        {!isOpen && isHovered && (
          <span
            aria-hidden="true"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-emerald-200 text-[var(--foreground)] text-xs font-semibold shadow-lg pointer-events-none"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-bright)]" />
            Overcast AI
          </span>
        )}

        <button
          ref={buttonRef}
          type="button"
          onClick={handleToggle}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocus={() => setIsHovered(true)}
          onBlur={() => setIsHovered(false)}
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={
            isOpen
              ? "Overcast AI köməkçisini bağla"
              : "Overcast AI köməkçisini aç"
          }
          className="relative inline-flex items-center justify-center p-1 rounded-full bg-white/90 border border-emerald-200/80 shadow-[0_12px_28px_-6px_rgba(4,120,87,0.28)] cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95"
        >
          <SiriAiOrb size={56} state={launcherOrbState} />
        </button>
      </div>
    </>
  );
}
