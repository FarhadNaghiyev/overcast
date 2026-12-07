import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, Clock, History } from "lucide-react";
import { HistoryView } from "@/components/HistoryView";
import { requireAuthContext } from "@/lib/business/auth-service";
import { listScansForUser } from "@/lib/business/scan-service";

async function HistoryContent() {
  await connection();
  const auth = await requireAuthContext();
  const scans = await listScansForUser(auth.user.id, { limit: 100 });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            İdarə panelinə qayıt
          </Link>
          <div className="flex items-center gap-2.5">
            <History
              className="w-6 h-6 text-[var(--accent)]"
              aria-hidden="true"
            />
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Skan Tarixçəniz
            </h1>
          </div>
          <p className="text-sm text-[var(--muted)]">
            Burada yalnız sizin hesabınıza aid skanlar göstərilir. Məxfilik üçün bütün hesabatlar 24 saatdan sonra serverlərdən avtomatik silinir.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--muted)] self-start">
          <Clock className="w-3.5 h-3.5 text-[var(--warning)]" aria-hidden="true" />
          24 saatlıq saxlama siyasəti aktivdir
        </span>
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
