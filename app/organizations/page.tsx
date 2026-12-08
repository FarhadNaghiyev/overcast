import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, Building2 } from "lucide-react";
import { OrganizationsManager } from "@/components/OrganizationsManager";
import { requireAuthContext } from "@/lib/business/auth-service";

async function OrganizationsContent() {
  await connection();
  const auth = await requireAuthContext();

  return (
    <div className="space-y-6">
      <div className="bento-card rounded-3xl overflow-hidden">
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#38bdf8]"
        />
        <div className="p-6 sm:p-7 space-y-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            İdarə panelinə qayıt
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent-soft)] border border-emerald-200 text-[var(--accent)]">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Təşkilatlar və Üzvlər
            </h1>
          </div>
          <p className="text-sm text-[var(--muted)] max-w-3xl">
            Öz təşkilatlarınızı idarə edin, e-poçt ünvanı ilə yeni istifadəçilər əlavə edin və ya sizi dəvət edən təşkilatlar arasında keçid edin.
          </p>
        </div>
      </div>

      <OrganizationsManager
        initialOrganizations={auth.organizations}
        initialActiveOrganizationId={auth.activeOrganizationId}
        currentUserEmail={auth.user.email}
      />
    </div>
  );
}

export default function OrganizationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-busy="true" aria-label="Təşkilatlar yüklənir">
          <div className="h-36 rounded-2xl border border-[var(--border)] bg-[var(--surface)] animate-pulse" />
          <div className="h-64 rounded-2xl border border-[var(--border)] bg-[var(--surface)] animate-pulse" />
        </div>
      }
    >
      <OrganizationsContent />
    </Suspense>
  );
}
