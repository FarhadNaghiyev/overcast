import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { ScanDetailView } from "@/components/ScanDetailView";
import { getOptimizedScan } from "@/lib/business/scan-service";
import { DEMO_SCAN_ID } from "@/lib/dal/demo-seeder";

async function DemoScanLoader() {
  await connection();

  let data = null;
  let dbUnavailable = false;
  try {
    data = await getOptimizedScan(DEMO_SCAN_ID);
  } catch {
    dbUnavailable = true;
  }

  if (dbUnavailable) {
    return (
      <div className="rounded-2xl border border-[var(--danger)]/40 bg-[var(--surface)] p-6 space-y-3">
        <div className="flex items-center gap-2 font-semibold text-[var(--danger)]">
          <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          MongoDB bağlantısı qurulmadı
        </div>
        <p className="text-sm text-[var(--muted)]">
          Demo skanı görmək üçün lokal MongoDB xidmətinin işlək olduğunu və{" "}
          <code className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] font-mono text-xs">
            MONGODB_URI
          </code>{" "}
          ünvanını yoxlayın.
        </p>
        <Link
          href="/"
          className="inline-flex items-center px-4 py-2 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] text-xs font-medium"
        >
          İdarə panelinə qayıt
        </Link>
      </div>
    );
  }

  if (!data) {
    notFound();
  }

  return <ScanDetailView initialData={data} isDemo />;
}

function DemoScanSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Demo skan yüklənir">
      <div className="h-16 rounded-2xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-[var(--surface)] border border-[var(--border)] animate-pulse"
          />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
    </div>
  );
}

export default function DemoScanPage() {
  return (
    <Suspense fallback={<DemoScanSkeleton />}>
      <DemoScanLoader />
    </Suspense>
  );
}
