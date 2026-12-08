"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type {
  CloudProvider,
  OrganizationDto,
  ScanSummaryDto,
} from "@/lib/core/types";
import { ScanHistoryList } from "./ScanHistoryList";

interface HistoryViewProps {
  initialScans: ScanSummaryDto[];
  organizations: OrganizationDto[];
}

export function HistoryView({
  initialScans,
  organizations,
}: HistoryViewProps) {
  const router = useRouter();
  const searchId = useId();
  const orgSelectId = useId();

  const [scans, setScans] = useState<ScanSummaryDto[]>(initialScans);
  const [query, setQuery] = useState("");
  const [providerFilter, setProviderFilter] = useState<"all" | CloudProvider>(
    "all"
  );
  const [orgFilter, setOrgFilter] = useState<string>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scans.filter((scan) => {
      if (providerFilter !== "all" && scan.provider !== providerFilter) {
        return false;
      }
      if (orgFilter !== "all" && scan.organizationId !== orgFilter) {
        return false;
      }
      if (!q) return true;
      return (
        scan.fileName.toLowerCase().includes(q) ||
        scan.organizationName.toLowerCase().includes(q)
      );
    });
  }, [scans, query, providerFilter, orgFilter]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/scans/${id}`, { method: "DELETE" });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        setError("Skan silinə bilmədi.");
        return;
      }
      setScans((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    } catch {
      setError("Bağlantı zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="bento-card rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5 space-y-1.5">
          <label
            htmlFor={searchId}
            className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
          >
            Fayl və ya təşkilat axtar
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Fayl adı..."
              className="w-full min-h-11 pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-sm text-[var(--foreground)]"
            />
          </div>
        </div>

        <div className="md:col-span-4 space-y-1.5">
          <label
            htmlFor={orgSelectId}
            className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
          >
            Təşkilat
          </label>
          <select
            id={orgSelectId}
            value={orgFilter}
            onChange={(e) => setOrgFilter(e.target.value)}
            className="w-full min-h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-sm text-[var(--foreground)]"
          >
            <option value="all">Bütün təşkilatlarım</option>
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex items-center gap-1 p-1 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/80">
          {(["all", "azure", "aws"] as const).map((provider) => {
            const active = providerFilter === provider;
            return (
              <button
                key={provider}
                type="button"
                onClick={() => setProviderFilter(provider)}
                aria-pressed={active}
                className={`flex-1 min-h-9 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs border border-emerald-200/80"
                    : "text-[var(--muted)] hover:text-[var(--foreground)] border border-transparent"
                }`}
              >
                {provider === "all"
                  ? "Hamısı"
                  : provider === "azure"
                    ? "Azure"
                    : "AWS"}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-[var(--danger)]">
          {error}
        </p>
      )}

      <ScanHistoryList
        scans={filtered}
        onDelete={handleDelete}
        deletingId={deletingId}
      />
    </div>
  );
}
