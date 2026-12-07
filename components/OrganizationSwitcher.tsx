"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, Check, Loader2, Users } from "lucide-react";
import type { OrganizationDto } from "@/lib/core/types";

interface OrganizationSwitcherProps {
  organizations: OrganizationDto[];
  activeOrganizationId: string | null;
}

export function OrganizationSwitcher({
  organizations,
  activeOrganizationId,
}: OrganizationSwitcherProps) {
  const router = useRouter();
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSelect(orgId: string) {
    if (orgId === activeOrganizationId || switchingId) return;
    setSwitchingId(orgId);
    setError(null);

    try {
      const res = await fetch("/api/organizations/active", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: orgId }),
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(payload?.error || "Təşkilat dəyişdirilə bilmədi.");
        return;
      }

      router.refresh();
    } catch {
      setError("Serverlə əlaqə qurmaq mümkün olmadı.");
    } finally {
      setSwitchingId(null);
    }
  }

  return (
    <section
      aria-label="Təşkilat seçimi"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Building2 className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
          <span>Təşkilatlarınız ({organizations.length})</span>
        </div>
        <Link
          href="/organizations"
          className="text-xs font-medium text-[var(--accent)] hover:underline"
        >
          Üzvləri və təşkilatları idarə et →
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {organizations.map((org) => {
          const isActive = org.id === activeOrganizationId;
          const isBusy = switchingId === org.id;
          return (
            <button
              key={org.id}
              type="button"
              onClick={() => handleSelect(org.id)}
              disabled={isBusy}
              aria-pressed={isActive}
              className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-10 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--foreground)] hover:border-[var(--accent)]"
              }`}
            >
              {isBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : isActive ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Building2 className="w-3.5 h-3.5 text-[var(--muted)]" aria-hidden="true" />
              )}
              <span>{org.name}</span>
              <span className="px-1.5 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)] text-[10px] font-semibold text-[var(--muted)]">
                {org.role === "owner" ? "Sahib" : "Üzv"}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[11px] text-[var(--muted)]">
                <Users className="w-3 h-3" aria-hidden="true" />
                {org.memberCount}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-xs text-[var(--danger)] font-medium">
          {error}
        </p>
      )}
    </section>
  );
}
