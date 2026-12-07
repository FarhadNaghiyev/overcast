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
      <div className="space-y-1.5">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          İdarə panelinə qayıt
        </Link>
        <div className="flex items-center gap-2.5">
          <Building2
            className="w-6 h-6 text-[var(--accent)]"
            aria-hidden="true"
          />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Təşkilatlar və Üzvlər
          </h1>
        </div>
        <p className="text-sm text-[var(--muted)] max-w-3xl">
          Öz təşkilatlarınızı idarə edin, e-poçt ünvanı ilə yeni istifadəçilər əlavə edin və ya sizi dəvət edən təşkilatlar arasında keçid edin.
        </p>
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
