import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, Clock, History, TrendingDown } from "lucide-react";
import { HistoryView } from "@/components/HistoryView";
import { requireAuthContext } from "@/lib/business/auth-service";
import { listScansForUser } from "@/lib/business/scan-service";
import { formatUsd } from "@/lib/ui/format";

async function HistoryContent() {
  await connection();
  const auth = await requireAuthContext();
  const scans = await listScansForUser(auth.user.id, { limit: 100 });
  const totalSavings = scans.reduce(
    (sum, item) => sum + item.totalMonthlySavings,
    0
  );

  return (
    <div className="space-y-6">
      <div className="bento-card rounded-3xl overflow-hidden">
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#38bdf8]"
        />
        <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              İdarə panelinə qayıt
            </Link>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent-soft)] border border-emerald-200 text-[var(--accent)]">
                <History className="w-5 h-5" aria-hidden="true" />
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Skan Tarixçəniz
              </h1>
            </div>
            <p className="text-sm text-[var(--muted)] max-w-2xl">
              Burada yalnız sizin hesabınıza aid skanlar göstərilir. Məxfilik üçün bütün hesabatlar 24 saatdan sonra avtomatik silinir.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="rounded-2xl border border-emerald-200 bg-[var(--accent-soft)]/80 px-4 py-2.5">
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--savings)]">
                <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                Toplam qənaət
              </div>
              <div className="font-display font-mono tabular-nums-mono font-extrabold text-base text-[var(--savings)]">
                {formatUsd(totalSavings)}/ay
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 px-4 py-2.5">
              <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--muted)]">
                <Clock className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                24s aktiv skan
              </div>
              <div className="font-display font-mono tabular-nums-mono font-extrabold text-base text-[var(--foreground)]">
                {scans.length} hesabat
              </div>
            </div>
          </div>
        </div>
      </div>

      <HistoryView initialScans={scans} organizations={auth.organizations} />
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-busy="true" aria-label="Tarixçə yüklənir">
          <div className="h-24 rounded-2xl border border-[var(--border)] bg-[var(--surface)] animate-pulse" />
          <div className="h-48 rounded-2xl border border-[var(--border)] bg-[var(--surface)] animate-pulse" />
        </div>
      }
    >
      <HistoryContent />
    </Suspense>
  );
}
