"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type { ScanDetailDto } from "@/lib/core/types";

const MAX_BYTES = 20_000_000;
const GZIP_THRESHOLD_BYTES = 256 * 1024;

interface CsvUploadFormProps {
  activeOrganizationId: string | null;
  activeOrganizationName: string | null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function prepareUploadFile(file: File): Promise<{
  payloadFile: File;
  compressed: boolean;
}> {
  if (
    file.size < GZIP_THRESHOLD_BYTES ||
    typeof CompressionStream === "undefined"
  ) {
    return { payloadFile: file, compressed: false };
  }

  try {
    const stream = file.stream().pipeThrough(new CompressionStream("gzip"));
    const compressedBlob = await new Response(stream).blob();
    if (compressedBlob.size > 0 && compressedBlob.size < file.size) {
      return {
        payloadFile: new File([compressedBlob], `${file.name}.gz`, {
          type: "application/gzip",
        }),
        compressed: true,
      };
    }
  } catch {
    // Fall back to raw CSV upload if browser stream compression fails.
  }

  return { payloadFile: file, compressed: false };
}

export function CsvUploadForm({
  activeOrganizationId,
  activeOrganizationName,
}: CsvUploadFormProps) {
  const router = useRouter();
  const inputId = useId();
  const headingId = useId();
  const helpId = useId();
  const errorId = useId();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function validateFile(file: File | null): string | null {
    if (!file || file.size === 0) {
      return "CSV faylı boşdur.";
    }
    if (!file.name.toLowerCase().endsWith(".csv")) {
      return "Yalnız .csv faylı qəbul olunur.";
    }
    if (file.size > MAX_BYTES) {
      return "CSV faylı maksimum 20 MB ola bilər.";
    }
    return null;
  }

  function handleFileSelected(file: File | null) {
    setSelectedFile(file);
    setErrorMessage(null);
    setStatusMessage(null);
  }

  async function submitFile(file: File | null) {
    const validationError = validateFile(file);
    if (validationError || !file) {
      setErrorMessage(validationError ?? "CSV faylı boşdur.");
      setStatusMessage(null);
      fileInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(
      file.size >= GZIP_THRESHOLD_BYTES
        ? "CSV faylı sıxılır, göndərilir və israf qaydaları yoxlanılır..."
        : "CSV faylı analiz olunur, AI xülasəsi hazırlanır..."
    );

    try {
      const { payloadFile, compressed } = await prepareUploadFile(file);
      const formData = new FormData();
      formData.append("file", payloadFile);
      formData.append("originalFileName", file.name);
      if (activeOrganizationId) {
        formData.append("organizationId", activeOrganizationId);
      }
      if (compressed) {
        formData.append("encoding", "gzip");
      }

      const res = await fetch("/api/scans", {
        method: "POST",
        body: formData,
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      const payload = (await res.json().catch(() => null)) as
        | ScanDetailDto
        | { error?: string }
        | null;

      if (!res.ok) {
        const msg =
          payload && "error" in payload && payload.error
            ? payload.error
            : res.status === 413
              ? "Fayl ölçüsü maksimum 20 MB limitini aşır. Zəhmət olmasa daha kiçik CSV faylı seçin."
              : "Skan zamanı gözlənilməz xəta baş verdi.";
        setErrorMessage(msg);
        setStatusMessage(null);
        return;
      }

      const detail = payload as ScanDetailDto;
      setStatusMessage(
        `Skan tamamlandı! ${detail.scan.findingCount} israf tapıntısı aşkarlandı.`
      );
      router.push(`/scans/${detail.scan.id}`);
      router.refresh();
    } catch {
      setErrorMessage(
        "Bağlantı zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin."
      );
      setStatusMessage(null);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await submitFile(selectedFile);
  }

  return (
    <section
      id="upload-studio"
      aria-labelledby={headingId}
      className="bento-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5 h-full"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--accent)]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CSV Skan Studiyası</span>
          </div>
          <h2
            id={headingId}
            className="font-display text-xl font-extrabold tracking-tight text-[var(--foreground)]"
          >
            Yeni bulud xərc skanı başlat
          </h2>
          <p id={helpId} className="text-xs sm:text-sm text-[var(--muted)]">
            Azure Cost Management və ya AWS CUR export-unu yükləyərək qənaəti hesablayın.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] shrink-0">
          {activeOrganizationName && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-200 bg-[var(--accent-soft)] font-medium text-[var(--accent)]">
              <Building2 className="w-3 h-3" aria-hidden="true" />
              {activeOrganizationName}
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)]">
            <Clock className="w-3 h-3 text-[var(--warning)]" aria-hidden="true" />
            24s saxlama
          </span>
        </div>
      </div>

      <form
        action="/api/scans"
        method="POST"
        encType="multipart/form-data"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 flex-1 flex flex-col justify-between"
      >
        <input
          ref={fileInputRef}
          id={inputId}
          name="file"
          type="file"
          accept=".csv,text/csv"
          required
          aria-invalid={errorMessage ? "true" : undefined}
          aria-describedby={errorMessage ? `${helpId} ${errorId}` : helpId}
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            handleFileSelected(file);
          }}
          className="sr-only"
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const dropped = e.dataTransfer.files?.[0] ?? null;
            handleFileSelected(dropped);
          }}
          className={`group relative rounded-2xl border-2 border-dashed p-6 sm:p-7 transition-all flex flex-col items-center justify-center text-center gap-4 flex-1 ${
            errorMessage
              ? "border-[var(--danger)]/60 bg-rose-50/40"
              : isDragging
                ? "border-[var(--accent-bright)] bg-emerald-50/75 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.2)]"
                : "border-[var(--border-strong)] bg-[var(--surface-subtle)]/55 hover:border-[var(--accent-bright)] hover:bg-[var(--accent-soft)]/35"
          }`}
        >
          {/* 3-Layer Floating Spatial Document Stack Illustration */}
          <div
            aria-hidden="true"
            className="relative w-20 h-16 flex items-center justify-center"
          >
            <span
              className={`absolute w-12 h-14 rounded-xl border border-sky-200/90 bg-[var(--secondary-soft)] shadow-xs transition-transform duration-300 ${
                isDragging
                  ? "-rotate-12 -translate-x-4"
                  : "-rotate-8 -translate-x-2.5 group-hover:-rotate-12 group-hover:-translate-x-3.5"
              }`}
            />
            <span
              className={`absolute w-12 h-14 rounded-xl border border-emerald-200/90 bg-[var(--accent-soft)] shadow-xs transition-transform duration-300 ${
                isDragging
                  ? "rotate-12 translate-x-4"
                  : "rotate-6 translate-x-2.5 group-hover:rotate-12 group-hover:translate-x-3.5"
              }`}
            />
            <span className="relative w-13 h-15 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-md flex flex-col items-center justify-center gap-1 text-[var(--accent)]">
              {selectedFile ? (
                <FileSpreadsheet className="w-6 h-6" />
              ) : (
                <Upload className="w-6 h-6" />
              )}
              <span className="text-[9px] font-mono font-bold tracking-wider text-[var(--muted)]">
                .CSV
              </span>
            </span>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={inputId}
              className="block text-sm font-semibold text-[var(--foreground)] cursor-pointer"
            >
              CSV faylını bura sürüşdürüb buraxın
            </label>
            <p className="text-xs text-[var(--muted)]">
              Azure Cost Management və ya AWS Cost &amp; Usage Report (.csv · maks. 20 MB)
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-semibold text-[var(--foreground)] shadow-xs hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              Kompüterdən fayl seçin
            </button>

            {selectedFile && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-[var(--surface)] px-3 py-1.5 text-xs shadow-xs">
                <FileSpreadsheet
                  className="w-4 h-4 text-[var(--savings)] shrink-0"
                  aria-hidden="true"
                />
                <span className="font-semibold text-[var(--foreground)] max-w-44 truncate">
                  {selectedFile.name}
                </span>
                <span className="font-mono text-[11px] text-[var(--muted)]">
                  {formatFileSize(selectedFile.size)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    handleFileSelected(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  aria-label="Seçilmiş faylı sil"
                  className="p-0.5 rounded-md hover:bg-[var(--surface-subtle)] text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        {(errorMessage || statusMessage) && (
          <div role="status" aria-live="polite" className="min-h-6 flex items-center">
            {errorMessage && (
              <p
                id={errorId}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--danger)]"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                {errorMessage}
              </p>
            )}
            {!errorMessage && statusMessage && (
              <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--savings)]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                {statusMessage}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[var(--muted)] font-medium">Nümunələr:</span>
            <a
              href="/api/sample-csv?provider=azure"
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-200/80 bg-[var(--secondary-soft)] text-[var(--secondary)] font-semibold hover:border-[var(--secondary)] transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Azure nümunə CSV
            </a>
            <a
              href="/api/sample-csv?provider=aws"
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200/80 bg-amber-50 text-[var(--warning)] font-semibold hover:border-[var(--warning)] transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              AWS nümunə CSV
            </a>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-emerald-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 rounded-xl font-semibold text-sm disabled:opacity-60 cursor-pointer shrink-0"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Analiz olunur...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" aria-hidden="true" />
                Skanı başlat
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
