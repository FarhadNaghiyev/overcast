import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Cpu,
  Globe,
  HardDrive,
  History,
} from "lucide-react";
import { CsvUploadForm } from "@/components/CsvUploadForm";
import { OrganizationSwitcher } from "@/components/OrganizationSwitcher";
import { ScanHistoryList } from "@/components/ScanHistoryList";
import { requireAuthContext } from "@/lib/business/auth-service";
import { listScansForUser } from "@/lib/business/scan-service";
import { formatUsd } from "@/lib/ui/format";

async function DashboardContent() {
  await connection();
  const auth = await requireAuthContext();

  const activeOrg =
    auth.organizations.find((org) => org.id === auth.activeOrganizationId) ??
    auth.organizations[0] ??
    null;

  let scans = null;
  let dbUnavailable = false;
  try {
    scans = await listScansForUser(auth.user.id, { limit: 100 });
  } catch {
    dbUnavailable = true;
  }

  const totalSavings =
    scans?.reduce((sum, item) => sum + item.totalMonthlySavings, 0) ?? 0;

  return (
    <div className="space-y-8">
      {/* Header & Rule Summary */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--accent)]/10 text-[var(--accent)]">
              Azure Cost Management &amp; AWS CUR
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Xoş gəldiniz, {auth.user.name}
            </h1>
            <p className="text-sm sm:text-base text-[var(--muted)] max-w-3xl leading-relaxed">
              CSV hesab-faktura export-unuzu yükləyin — Overcast provayderi
              avtomatik tanıyır, resursları birləşdirir, 3 FinOps qaydası üzrə
              aylıq qənaəti hesablayır və AI xülasəsi yaradır.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 px-4 py-3">
              <div className="text-[11px] font-medium text-[var(--muted)]">
                Aktiv skanlar (24s)
              </div>
              <div className="text-xl font-bold font-mono mt-0.5">
                {scans ? scans.length : "—"}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--savings)]/35 bg-emerald-50/70 px-4 py-3">
              <div className="text-[11px] font-medium text-[var(--savings)]">
                Ümumi aylıq qənaət
              </div>
              <div className="text-xl font-bold font-mono text-[var(--savings)] mt-0.5">
                {formatUsd(totalSavings)}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 p-3.5 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--warning)]">
              <HardDrive className="w-4 h-4" aria-hidden="true" />
              Qoşulmamış disk
            </div>
            <p className="text-xs text-[var(--muted)]">
              VM-ə bağlı olmayan disk/volume xərclərində 100% qənaət.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 p-3.5 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
              <Globe className="w-4 h-4" aria-hidden="true" />
              Boş Public IP
            </div>
            <p className="text-xs text-[var(--muted)]">
              İstifadə olunmayan Public və Elastic IP-lərdə 100% qənaət.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 p-3.5 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--danger)]">
              <Cpu className="w-4 h-4" aria-hidden="true" />
              Böyük VM (CPU &lt; 20%)
            </div>
            <p className="text-xs text-[var(--muted)]">
              Aşağı yüklü VM/EC2 ölçüsünü kiçildərək ~50% qənaət.
            </p>
          </div>
        </div>
      </section>

      {/* Organization Switcher */}
      <OrganizationSwitcher
        organizations={auth.organizations}
        activeOrganizationId={activeOrg?.id ?? null}
      />

      {/* CSV Upload Form */}
      <CsvUploadForm
        activeOrganizationId={activeOrg?.id ?? null}
        activeOrganizationName={activeOrg?.name ?? null}
      />

      {/* Recent Personal Scan History */}
      <section aria-labelledby="history-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <History
              className="w-5 h-5 text-[var(--accent)]"
              aria-hidden="true"
            />
            <h2 id="history-heading" className="text-xl font-semibold tracking-tight">
              Son skanlarınız
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1 text-[var(--muted)]">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              Yalnız sizin son 24 saatdakı skanlarınız
            </span>
            <Link
              href="/history"
              className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
            >
              Tam tarixçə
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {dbUnavailable || scans === null ? (
          <div className="rounded-2xl border border-[var(--danger)]/40 bg-[var(--surface)] p-6 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-sm text-[var(--danger)]">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              MongoDB bağlantısı qurulmadı
            </div>
            <p className="text-sm text-[var(--muted)]">
              Skan tarixçəsini oxumaq üçün MongoDB xidmətinin işlək olduğunu yoxlayın.
            </p>
          </div>
        ) : (
          <ScanHistoryList scans={scans.slice(0, 10)} />
        )}
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="İdarə paneli yüklənir">
      <div className="h-44 rounded-2xl border border-[var(--border)] bg-[var(--surface)] animate-pulse" />
      <div className="h-20 rounded-2xl border border-[var(--border)] bg-[var(--surface)] animate-pulse" />
      <div className="h-64 rounded-2xl border border-[var(--border)] bg-[var(--surface)] animate-pulse" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
