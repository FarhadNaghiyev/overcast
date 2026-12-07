import Link from "next/link";
import { ArrowRight, CloudLightning, UserPlus } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="relative bg-[#090b10]/88 backdrop-blur-xl">
      <section
        aria-labelledby="closing-cta-heading"
        className="border-b border-[var(--border)] py-20 lg:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[var(--border-strong)] bg-[#11151d]/90 p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-4 max-w-2xl">
              <span className="inline-block text-xs font-mono uppercase tracking-widest text-[#34d399]">
                İndi Başlayın
              </span>
              <h2
                id="closing-cta-heading"
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-[var(--foreground)]"
              >
                Növbəti bulud hesab-fakturasında artıq ödəməyin.
              </h2>
              <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed">
                Hesab yaradıb təşkilatınızı qurun, komanda üzvlərini e-poçt ilə
                dəvət edin və Azure/AWS CSV export-larınızı təhlükəsiz analiz
                edin.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 shrink-0">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-12 rounded-xl bg-[#34d399] text-[#031911] font-semibold text-sm sm:text-base hover:bg-[#4ade80] transition-colors"
              >
                İdarə Panelinə Keç
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-12 rounded-xl border border-[var(--border-strong)] bg-white/[0.04] text-[var(--foreground)] font-medium text-sm sm:text-base hover:border-[#38bdf8]/60 hover:bg-white/[0.08] transition-colors"
              >
                <UserPlus className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
                Qeydiyyat
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--muted)]">
        <div className="flex items-center gap-2.5 text-[var(--foreground)] font-medium">
          <CloudLightning className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
          <span>Overcast FinOps — Azure &amp; AWS bulud israfı analitikası</span>
        </div>

        <nav aria-label="Alt keçidlər" className="flex flex-wrap items-center gap-4">
          <Link href="/dashboard" className="hover:text-[var(--foreground)] py-1">
            İdarə paneli
          </Link>
          <Link href="/login" className="hover:text-[var(--foreground)] py-1">
            Daxil ol
          </Link>
          <Link href="/signup" className="hover:text-[var(--foreground)] py-1">
            Qeydiyyat
          </Link>
          <a
            href="/api/sample-csv?provider=azure"
            download
            className="hover:text-[var(--foreground)] py-1"
          >
            Azure nümunə CSV
          </a>
          <a
            href="/api/sample-csv?provider=aws"
            download
            className="hover:text-[var(--foreground)] py-1"
          >
            AWS nümunə CSV
          </a>
        </nav>
      </div>
    </footer>
  );
}
