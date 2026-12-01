"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Play,
  Upload,
  X,
} from "lucide-react";
import type { ScanDetailDto } from "@/lib/core/types";

const MAX_BYTES = 20_000_000;
const GZIP_THRESHOLD_BYTES = 256 * 1024;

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

export function CsvUploadForm() {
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
        : "CSV faylı analiz olunur və israf qaydaları yoxlanılır..."
    );

    try {
      const { payloadFile, compressed } = await prepareUploadFile(file);
      const formData = new FormData();
      formData.append("file", payloadFile);
      formData.append("originalFileName", file.name);
      if (compressed) {
        formData.append("encoding", "gzip");
      }

      const res = await fetch("/api/scans", {
        method: "POST",
        body: formData,
      });

      const payload = (await res.json().catch(() => null)) as
        | ScanDetailDto
        | { error?: string }
        | null;

      if (!res.ok) {
        const msg =
          payload && "error" in payload && payload.error
            ? payload.error
            : res.status === 413
              ? "Fayl ölçüsü serverin qəbul limitini aşır (413). Zəhmət olmasa daha kiçik CSV faylı seçin."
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
      setErrorMessage("Serverlə əlaqə qurmaq mümkün olmadı.");
      setStatusMessage(null);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await submitFile(selectedFile);
  }

  async function handleQuickSampleUpload(provider: "azure" | "aws") {
    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(
      `${provider === "aws" ? "AWS CUR" : "Azure"} nümunə faylı yüklənir və analiz olunur...`
    );

    try {
      const sampleRes = await fetch(`/api/sample-csv?provider=${provider}`);
      if (!sampleRes.ok) {
        throw new Error("Nümunə CSV yüklənmədi.");
      }
      const csvText = await sampleRes.text();
      const fileName =
        provider === "aws"
          ? "sample-aws-cur-export.csv"
          : "sample-azure-cost-export.csv";
      const file = new File([csvText], fileName, { type: "text/csv" });
      setSelectedFile(file);
      await submitFile(file);
    } catch {
      setErrorMessage("Nümunə CSV ilə skan başladılarkən xəta baş verdi.");
      setStatusMessage(null);
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div>
          <h2 id={headingId} className="text-lg font-semibold tracking-tight">
            Yeni bulud xərc skanı başlat
          </h2>
          <p id={helpId} className="text-sm text-[var(--muted)] mt-0.5">
            Azure Cost Management və ya AWS CUR (<code>.csv</code>, maks. 20 MB) faylını yükləyin.
          </p>
        </div>
      </div>

      <form
        action="/api/scans"
        method="POST"
        encType="multipart/form-data"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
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
          className={`relative rounded-xl border-2 border-dashed p-6 transition-colors ${
            errorMessage
              ? "border-[var(--danger)] bg-[var(--surface-subtle)]"
              : isDragging
                ? "border-[var(--accent)] bg-[var(--surface-subtle)]"
                : "border-[var(--border)] bg-[var(--surface-subtle)]/50 hover:border-[var(--accent)]"
          }`}
        >
          <div className="flex flex-col items-center text-center gap-3">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--accent)]">
              {selectedFile ? (
                <FileSpreadsheet className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Upload className="w-6 h-6" aria-hidden="true" />
              )}
            </span>

            <div>
              <label
                htmlFor={inputId}
                className="inline-block cursor-pointer text-sm font-medium text-[var(--foreground)] py-1"
              >
                CSV faylını seçin <span aria-hidden="true">*</span>{" "}
                <span className="text-[var(--muted)] font-normal">
                  və ya bura sürüşdürüb buraxın
                </span>
              </label>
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
                className="mt-2 block w-full max-w-sm mx-auto text-sm text-[var(--muted)] file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-[var(--accent)] file:text-[var(--accent-fg)] file:cursor-pointer cursor-pointer min-h-12"
              />
            </div>

            {selectedFile && (
              <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs">
                <FileSpreadsheet
                  className="w-4 h-4 text-[var(--savings)]"
                  aria-hidden="true"
                />
                <span className="font-medium">{selectedFile.name}</span>
                <span className="text-[var(--muted)]">
                  ({formatFileSize(selectedFile.size)})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    handleFileSelected(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  aria-label="Seçilmiş faylı sil"
                  className="p-0.5 rounded hover:bg-[var(--surface-subtle)] text-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div
          role="status"
          aria-live="polite"
          className="min-h-6 flex items-center"
        >
          {errorMessage && (
            <p
              id={errorId}
              className="inline-flex items-center gap-2 text-sm font-medium text-[var(--danger)]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              {errorMessage}
            </p>
          )}
          {!errorMessage && statusMessage && (
            <p className="inline-flex items-center gap-2 text-sm font-medium text-[var(--savings)]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              {statusMessage}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[var(--muted)]">Sürətli test:</span>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleQuickSampleUpload("azure")}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--accent)] font-medium transition-colors disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              Azure nümunəsini skan et
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleQuickSampleUpload("aws")}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--accent)] font-medium transition-colors disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-[var(--warning)]" aria-hidden="true" />
              AWS CUR nümunəsini skan et
            </button>
            <a
              href="/api/sample-csv?provider=azure"
              download
              className="inline-flex items-center gap-1 px-2.5 py-2 text-[var(--muted)] hover:text-[var(--foreground)] underline-offset-4 hover:underline"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Azure CSV
            </a>
            <a
              href="/api/sample-csv?provider=aws"
              download
              className="inline-flex items-center gap-1 px-2.5 py-2 text-[var(--muted)] hover:text-[var(--foreground)] underline-offset-4 hover:underline"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              AWS CSV
            </a>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-12 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer"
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
