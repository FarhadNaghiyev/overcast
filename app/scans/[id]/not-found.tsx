import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";

export default function ScanNotFound() {
  return (
    <div className="bento-card max-w-lg mx-auto my-12 rounded-3xl p-8 text-center space-y-4">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-emerald-200 text-[var(--accent)] mx-auto">
        <FileSearch className="w-6 h-6" aria-hidden="true" />
      </div>
      <h1 className="font-display text-xl font-bold">Skan tapılmadı</h1>
      <p className="text-sm text-[var(--muted)]">
        Axtardığınız skan mövcud deyil, 24 saatlıq saxlama müddəti bitib və ya bu hesaba aid deyil.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold hover:bg-[#065f46] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          İdarə panelinə qayıt
        </Link>
      </div>
    </div>
  );
}
