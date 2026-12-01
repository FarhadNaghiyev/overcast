import { Suspense } from "react";
import { connection } from "next/server";
import {
  AlertTriangle,
  Cpu,
  Globe,
  HardDrive,
  History,
} from "lucide-react";
import { CsvUploadForm } from "@/components/CsvUploadForm";
import { ScanHistoryList } from "@/components/ScanHistoryList";
import { listScans } from "@/lib/business/scan-service";

async function RecentScansSection() {
  await connection();

  let scans = null;
  let dbUnavailable = false;
  try {
    scans = await listScans();
  } catch {
    dbUnavailable = true;
  }

  if (dbUnavailable || scans === null) {
    return (
      <div className="rounded-2xl border border-[var(--danger)]/40 bg-[var(--surface)] p-6 space-y-2">
        <div className="flex items-center gap-2 font-semibold text-sm text-[var(--danger)]">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          MongoDB bağlantısı qurulmadı
        </div>
        <p className="text-sm text-[var(--muted)]">
          Skan tarixçəsini oxumaq və yeni skanları yadda saxlamaq üçün lokal MongoDB xidmətinin işlək olduğundan və{" "}
          <code className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] font-mono text-xs">
            .env.local
          </code>{" "}
          faylındakı{" "}
          <code className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] font-mono text-xs">
            MONGODB_URI
          </code>{" "}
          ünvanının düzgün olduğundan əmin olun.
        </p>
      </div>
    );
  }

  return <ScanHistoryList scans={scans} />;
}

function RecentScansSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Skan tarixçəsi yüklənir">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-24 rounded-2xl border border-[var(--border)] bg-[var(--surface)] animate-pulse"
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--accent)]/10 text-[var(--accent)]">
            Azure Cost Management &amp; AWS CUR
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Bulud xərclərindəki gizli israfı saniyələr içində aşkarlayın
          </h1>
          <p className="text-sm sm:text-base text-[var(--muted)] max-w-3xl leading-relaxed">
            CSV hesab-faktura export-unuzu yükləyin — Overcast avtomatik olaraq provayderi tanıyır,
            resursları birləşdirir, 3 FinOps qaydası üzrə potensial aylıq qənaəti hesablayır və istəyə bağlı AI xülasəsi yaradır.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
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

      {/* CSV Upload Form */}
      <CsvUploadForm />

      {/* Scan History */}
      <section aria-labelledby="history-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <History
              className="w-5 h-5 text-[var(--accent)]"
              aria-hidden="true"
            />
            <h2 id="history-heading" className="text-xl font-semibold tracking-tight">
              Son skanlar
            </h2>
          </div>
          <span className="text-xs text-[var(--muted)]">
            Ən son 100 skan göstərilir
          </span>
        </div>

        <Suspense fallback={<RecentScansSkeleton />}>
          <RecentScansSection />
        </Suspense>
      </section>
    </div>
  );
}
