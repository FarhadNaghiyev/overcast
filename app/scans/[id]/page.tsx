import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { ScanDetailView } from "@/components/ScanDetailView";
import { requireAuthContext } from "@/lib/business/auth-service";
import { getOptimizedScanForUser } from "@/lib/business/scan-service";
import { isValidUuid } from "@/lib/http/cors";

async function ScanDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const auth = await requireAuthContext();
  const { id } = await params;

  if (!isValidUuid(id)) {
    notFound();
  }

  let data = null;
  let dbUnavailable = false;
  try {
    data = await getOptimizedScanForUser(id, auth.user.id);
  } catch {
    dbUnavailable = true;
  }

  if (dbUnavailable) {
    return (
      <div className="rounded-2xl border border-[var(--danger)]/40 bg-[var(--surface)] p-6 space-y-3">
        <div className="flex items-center gap-2 font-semibold text-[var(--danger)]">
          <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          MongoDB əlçatan deyil
        </div>
        <p className="text-sm text-[var(--muted)]">
          Skan məlumatlarını oxumaq mümkün olmadı. MongoDB bağlantısını yoxlayıb səhifəni yeniləyin.
        </p>
        <Link
          href="/dashboard"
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

  return <ScanDetailView initialData={data} />;
}

function ScanDetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Skan məlumatları yüklənir">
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

export default function ScanDetailPage(props: PageProps<"/scans/[id]">) {
  return (
    <Suspense fallback={<ScanDetailSkeleton />}>
      <ScanDetailLoader params={props.params} />
    </Suspense>
  );
}
