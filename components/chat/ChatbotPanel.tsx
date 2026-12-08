"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  ArrowUp,
  Check,
  Copy,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import type { ChatMessageDto, ChatResponseDto } from "@/lib/core/types";
import { formatUsd } from "@/lib/ui/format";
import { FormattedMessage } from "./format-message";
import { SiriAiOrb, type SiriOrbState } from "./SiriAiOrb";

interface UiChatMessage extends ChatMessageDto {
  id: string;
  mode?: "ai" | "fallback";
}

interface ChatbotPanelProps {
  isOpen: boolean;
  onClose: () => void;
  panelId: string;
  userName: string;
  activeOrganizationId: string | null;
  activeOrganizationName: string | null;
  scanCount: number;
  totalMonthlySavings: number;
  focusedScanId?: string | null;
  focusedScanFileName?: string | null;
  onOrbStateChange?: (state: SiriOrbState) => void;
}

const DEFAULT_PROMPTS = [
  "Ən böyük qənaət haradadır?",
  "Böyük VM-lər üzrə tövsiyələr nədir?",
  "Qoşulmamış diskləri və IP-ləri yoxla",
  "Resursları silməzdən əvvəl nəyi yoxlayım?",
] as const;

const FOCUSED_SCAN_PROMPTS = [
  "Bu skanda ən böyük qənaət haradadır?",
  "Böyük VM-ləri və tövsiyələri göstər",
  "Qoşulmamış diskləri necə təmizləyim?",
  "Silməzdən əvvəl təhlükəsizlik yoxlaması",
] as const;

const MAX_INPUT_LENGTH = 2000;

export function ChatbotPanel({
  isOpen,
  onClose,
  panelId,
  userName,
  activeOrganizationId,
  activeOrganizationName,
  scanCount,
  totalMonthlySavings,
  focusedScanId = null,
  focusedScanFileName = null,
  onOrbStateChange,
}: ChatbotPanelProps) {
  const router = useRouter();
  const titleId = useId();
  const inputId = useId();

  const [messages, setMessages] = useState<UiChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [orbState, setOrbState] = useState<SiriOrbState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastMode, setLastMode] = useState<"ai" | "fallback" | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateOrbState = useCallback(
    (next: SiriOrbState) => {
      setOrbState(next);
      onOrbStateChange?.(next);
    },
    [onOrbStateChange]
  );

  // Focus composer when opened and close on Escape.
  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = setTimeout(() => {
      textareaRef.current?.focus();
    }, 60);

    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Auto-scroll to latest message.
  useEffect(() => {
    if (!isOpen) return;
    logEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isSending, isOpen]);

  // Clean up timers and in-flight requests on unmount.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  function resizeTextarea(el: HTMLTextAreaElement | null) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }

  async function sendHistory(nextHistory: UiChatMessage[]) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (pulseTimerRef.current) {
      clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }

    setErrorMessage(null);
    setIsSending(true);
    updateOrbState("thinking");

    try {
      const payloadMessages: ChatMessageDto[] = nextHistory.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: payloadMessages,
          scanId: focusedScanId ?? undefined,
          organizationId: activeOrganizationId ?? undefined,
        }),
        signal: controller.signal,
      });

      if (res.status === 401) {
        onClose();
        router.push("/login");
        return;
      }

      if (!res.ok) {
        let serverError = "AI cavabı alınarkən xəta baş verdi.";
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson.error) serverError = errJson.error;
        } catch {
          // Keep default error message when response body is not JSON.
        }
        setErrorMessage(serverError);
        updateOrbState("idle");
        return;
      }

      const data = (await res.json()) as ChatResponseDto;
      const assistantMessage: UiChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.reply,
        mode: data.mode,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setLastMode(data.mode);
      updateOrbState("responding");

      pulseTimerRef.current = setTimeout(() => {
        updateOrbState("idle");
      }, 1600);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setErrorMessage(
        "Şəbəkə xətası baş verdi. Bağlantını yoxlayıb yenidən cəhd edin."
      );
      updateOrbState("idle");
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsSending(false);
    }
  }

  function submitUserText(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userMsg: UiChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed.slice(0, MAX_INPUT_LENGTH),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    void sendHistory(nextHistory);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submitUserText(input);
  }

  function handleTextareaKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitUserText(input);
    }
  }

  function handleRetry() {
    if (messages.length === 0 || isSending) return;
    void sendHistory(messages);
  }

  function handleReset() {
    abortRef.current?.abort();
    if (pulseTimerRef.current) {
      clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    setMessages([]);
    setErrorMessage(null);
    setLastMode(null);
    setIsSending(false);
    updateOrbState("idle");
    textareaRef.current?.focus();
  }

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedId(null);
      }, 1600);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  }

  const quickPrompts = focusedScanId ? FOCUSED_SCAN_PROMPTS : DEFAULT_PROMPTS;
  const contextLabel =
    focusedScanFileName || activeOrganizationName || "FinOps Köməkçisi";

  return (
    <section
      id={panelId}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      hidden={!isOpen}
      className={`fixed bottom-[5.25rem] right-4 sm:bottom-24 sm:right-6 z-40 w-[min(420px,calc(100vw-2rem))] h-[min(600px,calc(100dvh-7.5rem))] rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden ${
        isOpen ? "chat-panel-enter" : "hidden"
      }`}
    >
      {/* Subtle iridescent top hairline */}
      <div
        aria-hidden="true"
        className="h-0.5 w-full bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#38bdf8] shrink-0"
      />

      {/* Header */}
      <header className="px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)]/90 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <SiriAiOrb size={36} state={orbState} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2
                id={titleId}
                className="text-sm font-semibold tracking-tight text-[var(--foreground)]"
              >
                Overcast AI
              </h2>
              {lastMode && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--muted)]">
                  {lastMode === "ai" ? "AI" : "Lokal analiz"}
                </span>
              )}
            </div>
            <p
              className="text-[11px] text-[var(--muted)] truncate"
              title={contextLabel}
            >
              {contextLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Söhbəti sıfırla"
              title="Yeni söhbət"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Söhbət pəncərəsini bağla"
            title="Bağla (Esc)"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Message Log */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Söhbət tarixçəsi"
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-2 py-4 space-y-5">
            <SiriAiOrb size={62} state={orbState} />

            <div className="space-y-1.5 max-w-xs">
              <p className="text-base font-semibold text-[var(--foreground)]">
                Salam, {userName}
              </p>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                {scanCount > 0 ? (
                  <>
                    Son 24 saatda{" "}
                    <span className="font-semibold text-[var(--foreground)]">
                      {scanCount} aktiv skan
                    </span>{" "}
                    və{" "}
                    <span className="font-mono font-semibold text-[var(--savings)]">
                      {formatUsd(totalMonthlySavings)}/ay
                    </span>{" "}
                    qənaət potensialınız analizə hazırdır.
                  </>
                ) : (
                  "Azure və ya AWS CSV hesab-fakturanızı yüklədikdən sonra israf və qənaət imkanları barədə istənilən sualı verə bilərsiniz."
                )}
              </p>
            </div>

            <div className="w-full grid grid-cols-1 gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitUserText(prompt)}
                  disabled={isSending}
                  className="text-left px-3.5 py-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/75 hover:border-[var(--accent)] hover:bg-[var(--surface-subtle)] text-xs font-medium text-[var(--foreground)] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      isUser
                        ? "bg-[var(--accent)] text-[var(--accent-fg)] rounded-br-md"
                        : "bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--foreground)] rounded-bl-md"
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {msg.content}
                      </p>
                    ) : (
                      <FormattedMessage content={msg.content} />
                    )}
                  </div>

                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg.id, msg.content)}
                      aria-label="Cavabı kopyala"
                      className="mt-1 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check
                            className="w-3 h-3 text-[var(--savings)]"
                            aria-hidden="true"
                          />
                          <span>Kopyalandı</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>Kopyala</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-bl-md border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center gap-1 h-4"
                  >
                    <span
                      className="chat-wave-bar w-1 h-3.5 rounded-full bg-emerald-500"
                      style={{ animationDelay: "0ms" }}
                    />
                    <span
                      className="chat-wave-bar w-1 h-4 rounded-full bg-sky-500"
                      style={{ animationDelay: "160ms" }}
                    />
                    <span
                      className="chat-wave-bar w-1 h-3.5 rounded-full bg-teal-400"
                      style={{ animationDelay: "320ms" }}
                    />
                  </span>
                  <span>Analiz edilir...</span>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl border border-[var(--danger)]/40 bg-rose-50/80 px-3.5 py-2.5 text-xs text-[var(--danger)] flex items-start justify-between gap-2"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle
                    className="w-4 h-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1 font-semibold underline shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  Yenidən
                </button>
              </div>
            )}

            <div ref={logEndRef} />
          </>
        )}
      </div>

      {/* Footer Composer */}
      <footer className="p-3 border-t border-[var(--border)] bg-[var(--surface)] shrink-0 space-y-1.5">
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <label htmlFor={inputId} className="visually-hidden">
            FinOps sualınızı yazın
          </label>
          <textarea
            id={inputId}
            ref={textareaRef}
            rows={1}
            value={input}
            maxLength={MAX_INPUT_LENGTH}
            onChange={(e) => {
              setInput(e.target.value);
              resizeTextarea(e.target);
            }}
            onKeyDown={handleTextareaKeyDown}
            placeholder="Bulud xərcləri haqqında soruşun..."
            disabled={isSending}
            className="flex-1 resize-none rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 px-3.5 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] transition-colors disabled:opacity-60 max-h-30"
          />
          <button
            type="submit"
            disabled={isSending || input.trim().length === 0}
            aria-label="Mesajı göndər"
            className="inline-flex items-center justify-center min-w-10 min-h-10 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            <ArrowUp className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
        <p className="text-[11px] text-center text-[var(--muted)]">
          Skan məlumatları yalnız son 24 saatlıq sessiyanızdan oxunur.
        </p>
      </footer>
    </section>
  );
}
