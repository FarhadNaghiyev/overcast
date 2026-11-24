import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";

export default function ScanNotFound() {
  return (
    <div className="max-w-lg mx-auto my-12 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-4">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[var(--surface-subtle)] text-[var(--muted)] mx-auto">
        <FileSearch className="w-6 h-6" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-bold">Skan tapılmadı</h1>
      <p className="text-sm text-[var(--muted)]">
        Axtardığınız skan ID-si mövcud deyil və ya yanlış UUID formatındadır.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          İdarə panelinə qayıt
        </Link>
        <Link
          href="/scans/demo"
          className="inline-flex items-center px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-sm font-medium"
        >
          Demo skanı aç
        </Link>
      </div>
    </div>
  );
}
