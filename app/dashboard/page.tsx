import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  Cpu,
  Globe,
  HardDrive,
  History,
  Layers,
  TrendingDown,
  Upload,
  Wallet,
} from "lucide-react";
import { ChatbotLauncher } from "@/components/chat/ChatbotLauncher";
import { CsvUploadForm } from "@/components/CsvUploadForm";
import { OrganizationSwitcher } from "@/components/OrganizationSwitcher";
import { ScanHistoryList } from "@/components/ScanHistoryList";
import { SavingsRing } from "@/components/ui/SavingsRing";
import { TiltCard } from "@/components/ui/TiltCard";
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
  let dataUnavailable = false;
  try {
    scans = await listScansForUser(auth.user.id, { limit: 100 });
  } catch {
    dataUnavailable = true;
  }

  const totalMonthlyCost =
    scans?.reduce((sum, item) => sum + item.totalMonthlyCost, 0) ?? 0;
  const totalSavings =
    scans?.reduce((sum, item) => sum + item.totalMonthlySavings, 0) ?? 0;
  const annualSavings = totalSavings * 12;
  const totalFindings =
    scans?.reduce((sum, item) => sum + item.findingCount, 0) ?? 0;
  const savingsPercent =
    totalMonthlyCost > 0 ? (totalSavings / totalMonthlyCost) * 100 : 0;

  const azureCount =
    scans?.filter((item) => item.provider === "azure").length ?? 0;
  const awsCount = scans?.filter((item) => item.provider === "aws").length ?? 0;

  return (
    <div className="space-y-7">
      {/* Top Workspace Command Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-200 bg-[var(--accent-soft)] text-[11px] font-mono font-semibold tracking-wide text-[var(--accent)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-bright)]" />
            AZURE COST MANAGEMENT · AWS CUR
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
            Xoş gəldiniz, {auth.user.name}
          </h1>
          <p className="text-sm text-[var(--muted)] max-w-2xl">
            Bulud xərclərinizdəki gizli israfı avtomatik aşkarlayın, aylıq qənaəti izləyin və AI tövsiyələri alın.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <OrganizationSwitcher
            organizations={auth.organizations}
            activeOrganizationId={activeOrg?.id ?? null}
          />
          <a
            href="#upload-studio"
            className="btn-emerald-primary inline-flex items-center gap-2 px-4 py-2.5 min-h-11 rounded-xl text-xs sm:text-sm font-semibold"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            Yeni Skan
          </a>
        </div>
      </section>

      {/* Row 1 — 4-Column Executive KPI Grid */}
      <section
        aria-label="Əsas FinOps göstəriciləri"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <TiltCard className="bento-hero-emerald rounded-2xl p-5">
          <div className="h-full flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--savings)]">
                Ümumi aylıq qənaət
              </span>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-300/60 text-[var(--savings)]">
                <TrendingDown className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>

            <div>
              <div className="font-display text-3xl font-extrabold font-mono tabular-nums-mono text-[var(--savings)] tracking-tight">
                {formatUsd(totalSavings)}
              </div>
              <p className="text-xs text-[var(--muted)] mt-1 font-mono tabular-nums-mono">
                İllik proqnoz: {formatUsd(annualSavings)}
              </p>
            </div>
          </div>
        </TiltCard>

        <div className="bento-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--muted)]">
              Analiz edilən xərc
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--secondary-soft)] border border-sky-200/80 text-[var(--secondary)]">
              <Wallet className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold font-mono tabular-nums-mono text-[var(--foreground)]">
              {formatUsd(totalMonthlyCost)}
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              {scans && scans.length > 0
                ? `${azureCount} Azure · ${awsCount} AWS`
                : "CSV yükləndikdən sonra hesablanır"}
            </p>
          </div>
        </div>

        <div className="bento-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--muted)]">
              İsraf tapıntıları
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-50 border border-amber-200/80 text-[var(--warning)]">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold font-mono tabular-nums-mono text-[var(--foreground)]">
              {scans ? totalFindings : "—"}
            </div>
            <p className="text-xs text-[var(--muted)] mt-1">
              3 FinOps qaydası üzrə aşkarlanıb
            </p>
          </div>
        </div>

        <div className="bento-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--muted)]">
              Aktiv skanlar (24s)
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--accent-soft)] border border-emerald-200/80 text-[var(--accent)]">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold font-mono tabular-nums-mono text-[var(--foreground)]">
              {scans ? scans.length : "—"}
            </div>
            <Link
              href="/history"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline mt-1"
            >
              Tam tarixçəyə bax
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Row 2 — 12-Column Asymmetric Upload Studio & FinOps Rules Engine */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7">
          <CsvUploadForm
            activeOrganizationId={activeOrg?.id ?? null}
            activeOrganizationName={activeOrg?.name ?? null}
          />
        </div>

        <aside
          aria-label="FinOps aşkarlama mühərriki"
          className="xl:col-span-5 bento-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6"
        >
          <div className="flex items-center gap-5">
            <SavingsRing
              percent={savingsPercent}
              size={116}
              strokeWidth={11}
              label="İsraf payı"
            />
            <div className="space-y-1.5 min-w-0">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--secondary)]">
                FinOps Mühərriki
              </span>
              <h2 className="font-display text-lg font-extrabold tracking-tight text-[var(--foreground)]">
                Qənaət potensialı
              </h2>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                {scans && scans.length > 0
                  ? `Aktiv skanlarda ümumi xərcin ${savingsPercent.toFixed(1)}%-i optimallaşdırıla bilər.`
                  : "Overcast hər CSV sətirini 3 deterministik qayda ilə yoxlayır."}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/55 p-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 text-[var(--warning)] shrink-0">
                  <HardDrive className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--foreground)]">
                    01 · Qoşulmamış disk
                  </div>
                  <p className="text-[11px] text-[var(--muted)] truncate">
                    VM-ə bağlı olmayan disk və volume xərcləri
                  </p>
                </div>
              </div>
              <span className="px-2 py-1 rounded-lg bg-amber-50 border border-amber-200/70 font-mono text-[11px] font-bold text-[var(--warning)] shrink-0">
                100%
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/55 p-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--secondary-soft)] border border-sky-200/80 text-[var(--secondary)] shrink-0">
                  <Globe className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--foreground)]">
                    02 · Boş Public IP
                  </div>
                  <p className="text-[11px] text-[var(--muted)] truncate">
                    İstifadəsiz Public və Elastic IP ünvanları
                  </p>
                </div>
              </div>
              <span className="px-2 py-1 rounded-lg bg-[var(--secondary-soft)] border border-sky-200/70 font-mono text-[11px] font-bold text-[var(--secondary)] shrink-0">
                100%
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/55 p-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-rose-50 border border-rose-200/80 text-[var(--danger)] shrink-0">
                  <Cpu className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--foreground)]">
                    03 · Böyük VM (CPU &lt; 20%)
                  </div>
                  <p className="text-[11px] text-[var(--muted)] truncate">
                    Aşağı yüklü VM/EC2 ölçüsünün kiçildilməsi
                  </p>
                </div>
              </div>
              <span className="px-2 py-1 rounded-lg bg-rose-50 border border-rose-200/70 font-mono text-[11px] font-bold text-[var(--danger)] shrink-0">
                ~50%
              </span>
            </div>
          </div>
        </aside>
      </section>

      {/* Row 3 — Recent Personal Scan History */}
      <section aria-labelledby="history-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--accent-soft)] border border-emerald-200 text-[var(--accent)]">
              <History className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2
              id="history-heading"
              className="font-display text-xl font-extrabold tracking-tight text-[var(--foreground)]"
            >
              Son skanlarınız
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
              <Clock className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              Son 24 saatdakı hesabatlar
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

        {dataUnavailable || scans === null ? (
          <div className="bento-card rounded-2xl border-[var(--danger)]/35 p-6 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-sm text-[var(--danger)]">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Skan tarixçəsi hazırda yüklənə bilmədi
            </div>
            <p className="text-sm text-[var(--muted)]">
              Məlumatlar müvəqqəti əlçatan deyil. Zəhmət olmasa bir az sonra səhifəni yeniləyin.
            </p>
          </div>
        ) : (
          <ScanHistoryList scans={scans.slice(0, 10)} />
        )}
      </section>

      <ChatbotLauncher
        userName={auth.user.name}
        activeOrganizationId={activeOrg?.id ?? null}
        activeOrganizationName={activeOrg?.name ?? null}
        scanCount={scans?.length ?? 0}
        totalMonthlySavings={totalSavings}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-7" aria-busy="true" aria-label="İdarə paneli yüklənir">
      <div className="h-20 rounded-2xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 rounded-2xl bg-[var(--surface)] border border-[var(--border)] animate-pulse"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 h-80 rounded-3xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        <div className="xl:col-span-5 h-80 rounded-3xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
      </div>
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
