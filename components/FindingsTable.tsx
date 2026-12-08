"use client";

import { useId, useMemo, useState } from "react";
import {
  ArrowUp,
  Check,
  Copy,
  Cpu,
  Globe,
  HardDrive,
  Search,
} from "lucide-react";
import type { FindingCategory, FindingDto } from "@/lib/core/types";
import { CATEGORY_LABELS, formatUsd } from "@/lib/ui/format";

type CategoryFilter = "ALL" | FindingCategory;
type SortColumn =
  | "resourceName"
  | "category"
  | "monthlyCost"
  | "estimatedMonthlySavings";
type SortDirection = "ascending" | "descending";

interface FindingsTableProps {
  findings: FindingDto[];
}

const COLLATOR = new Intl.Collator("az", {
  numeric: true,
  sensitivity: "base",
});

const CATEGORY_OPTIONS: Array<{ value: CategoryFilter; label: string }> = [
  { value: "ALL", label: "Hamısı" },
  { value: "UnattachedDisk", label: CATEGORY_LABELS.UnattachedDisk },
  { value: "IdlePublicIp", label: CATEGORY_LABELS.IdlePublicIp },
  { value: "OversizedVm", label: CATEGORY_LABELS.OversizedVm },
];

const SORT_COLUMN_LABELS: Record<SortColumn, string> = {
  resourceName: "Resurs",
  category: "Kateqoriya",
  monthlyCost: "Aylıq xərc",
  estimatedMonthlySavings: "Təxmini qənaət",
};

function CategoryBadge({ category }: { category: FindingCategory }) {
  if (category === "UnattachedDisk") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-amber-200/80 text-xs font-semibold bg-amber-50 text-[var(--warning)] whitespace-nowrap">
        <HardDrive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {CATEGORY_LABELS[category]}
      </span>
    );
  }
  if (category === "IdlePublicIp") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-sky-200/80 text-xs font-semibold bg-[var(--secondary-soft)] text-[var(--secondary)] whitespace-nowrap">
        <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {CATEGORY_LABELS[category]}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-rose-200/80 text-xs font-semibold bg-rose-50 text-[var(--danger)] whitespace-nowrap">
      <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {CATEGORY_LABELS[category]}
    </span>
  );
}

export function FindingsTable({ findings }: FindingsTableProps) {
  const searchId = useId();
  const captionId = useId();
  const radioGroupName = useId();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
  const [sortColumn, setSortColumn] = useState<SortColumn>(
    "estimatedMonthlySavings"
  );
  const [sortDirection, setSortDirection] =
    useState<SortDirection>("descending");
  const [statusAnnouncement, setStatusAnnouncement] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      ALL: findings.length,
      UnattachedDisk: 0,
      IdlePublicIp: 0,
      OversizedVm: 0,
    };
    for (const f of findings) {
      counts[f.category] += 1;
    }
    return counts;
  }, [findings]);

  const filteredAndSorted = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const filtered = findings.filter((item) => {
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        item.resourceName.toLowerCase().includes(normalizedQuery) ||
        item.resourceId.toLowerCase().includes(normalizedQuery) ||
        item.resourceType.toLowerCase().includes(normalizedQuery) ||
        item.reason.toLowerCase().includes(normalizedQuery) ||
        item.recommendation.toLowerCase().includes(normalizedQuery)
      );
    });

    const factor = sortDirection === "ascending" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortColumn === "monthlyCost") {
        return factor * (a.monthlyCost - b.monthlyCost);
      }
      if (sortColumn === "estimatedMonthlySavings") {
        return factor * (a.estimatedMonthlySavings - b.estimatedMonthlySavings);
      }
      if (sortColumn === "category") {
        return (
          factor *
          COLLATOR.compare(
            CATEGORY_LABELS[a.category],
            CATEGORY_LABELS[b.category]
          )
        );
      }
      return factor * COLLATOR.compare(a.resourceName, b.resourceName);
    });
  }, [findings, query, categoryFilter, sortColumn, sortDirection]);

  function handleSort(column: SortColumn) {
    const nextDirection: SortDirection =
      sortColumn === column && sortDirection === "ascending"
        ? "descending"
        : sortColumn === column
          ? "ascending"
          : "ascending";

    setSortColumn(column);
    setSortDirection(nextDirection);
    const dirLabel = nextDirection === "ascending" ? "artan" : "azalan";
    setStatusAnnouncement(
      `${SORT_COLUMN_LABELS[column]} üzrə ${dirLabel} sıralandı, ${filteredAndSorted.length} sətir`
    );
  }

  async function handleCopy(resourceId: string) {
    try {
      await navigator.clipboard.writeText(resourceId);
      setCopiedId(resourceId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === resourceId ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts.
    }
  }

  return (
    <section aria-labelledby={captionId} className="space-y-4">
      <search className="bento-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex-1 max-w-md space-y-1.5">
            <label
              htmlFor={searchId}
              className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
            >
              Tapıntılarda axtarış
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id={searchId}
                name="q"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Resurs adı, ID, növ və ya tövsiyə..."
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="w-full min-h-12 pl-10 pr-4 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/75 text-[var(--foreground)] placeholder:text-[var(--muted)] focus:bg-[var(--surface)] focus:border-[var(--accent)] transition-colors"
              />
            </div>
          </div>

          <fieldset className="space-y-1.5">
            <legend className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Kateqoriya üzrə filtr
            </legend>
            <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/80">
              {CATEGORY_OPTIONS.map((option) => {
                const checked = categoryFilter === option.value;
                return (
                  <label
                    key={option.value}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 min-h-10 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                      checked
                        ? "bg-[var(--surface)] text-[var(--accent)] font-semibold shadow-xs border border-emerald-200/80"
                        : "text-[var(--muted)] hover:text-[var(--foreground)] border border-transparent"
                    }`}
                  >
                    <input
                      type="radio"
                      name={radioGroupName}
                      value={option.value}
                      checked={checked}
                      onChange={() => setCategoryFilter(option.value)}
                      className="sr-only"
                    />
                    <span>{option.label}</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-[var(--surface-subtle)] text-[11px] font-mono tabular-nums-mono text-[var(--muted)]">
                      {categoryCounts[option.value]}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>
      </search>

      <div
        role="status"
        aria-live="polite"
        className="visually-hidden"
      >
        {statusAnnouncement}
      </div>

      {filteredAndSorted.length === 0 ? (
        <div className="bento-card rounded-2xl p-10 text-center">
          <p className="font-medium text-sm">
            {findings.length === 0
              ? "Bu skanda heç bir israfçı resurs aşkarlanmadı."
              : "Seçilmiş filtr və ya axtarışa uyğun tapıntı tapılmadı."}
          </p>
          {findings.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategoryFilter("ALL");
              }}
              className="mt-3 inline-flex items-center px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-medium hover:border-[var(--accent)]"
            >
              Filtrləri sıfırla
            </button>
          )}
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="table-wrapper"
        >
          <table className="findings-table">
            <caption
              id={captionId}
              className="text-start px-4 py-3 text-sm font-semibold border-b border-[var(--border)] bg-[var(--surface)]"
            >
              Aşkarlanmış israf tapıntıları ({filteredAndSorted.length} /{" "}
              {findings.length})
            </caption>
            <thead>
              <tr>
                <th
                  scope="col"
                  aria-sort={
                    sortColumn === "resourceName" ? sortDirection : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleSort("resourceName")}
                  >
                    <span>Resurs</span>
                    <span className="sort-indicator" aria-hidden="true">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sortColumn === "category" ? sortDirection : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleSort("category")}
                  >
                    <span>Kateqoriya</span>
                    <span className="sort-indicator" aria-hidden="true">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </th>
                <th scope="col">Səbəb</th>
                <th scope="col">Tövsiyə</th>
                <th
                  scope="col"
                  aria-sort={
                    sortColumn === "monthlyCost" ? sortDirection : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleSort("monthlyCost")}
                  >
                    <span>Aylıq xərc</span>
                    <span className="sort-indicator" aria-hidden="true">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={
                    sortColumn === "estimatedMonthlySavings"
                      ? sortDirection
                      : undefined
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleSort("estimatedMonthlySavings")}
                  >
                    <span>Təxmini qənaət</span>
                    <span className="sort-indicator" aria-hidden="true">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSorted.map((finding) => (
                <tr key={finding.id}>
                  <th scope="row" className="min-w-52 max-w-xs">
                    <div className="space-y-1">
                      <div className="font-semibold text-[var(--foreground)] break-words">
                        {finding.resourceName}
                      </div>
                      <div className="text-xs font-normal text-[var(--muted)]">
                        {finding.resourceType || "Naməlum növ"}
                      </div>
                      <div className="flex items-center gap-1.5 pt-1">
                        <code
                          title={finding.resourceId}
                          className="px-2 py-0.5 rounded-md bg-[var(--surface-subtle)] border border-[var(--border)] text-[11px] font-mono font-normal text-[var(--muted)] truncate max-w-44"
                        >
                          {finding.resourceId}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy(finding.resourceId)}
                          aria-label={`${finding.resourceName} resurs ID-sini kopyala`}
                          className="p-1 rounded-md hover:bg-[var(--surface-subtle)] text-[var(--muted)] hover:text-[var(--accent)] shrink-0 cursor-pointer"
                        >
                          {copiedId === finding.resourceId ? (
                            <Check
                              className="w-3.5 h-3.5 text-[var(--savings)]"
                              aria-hidden="true"
                            />
                          ) : (
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  </th>
                  <td>
                    <CategoryBadge category={finding.category} />
                  </td>
                  <td className="min-w-48 text-[var(--foreground)]">
                    {finding.reason}
                  </td>
                  <td className="min-w-48 text-[var(--muted)]">
                    {finding.recommendation}
                  </td>
                  <td
                    data-value={finding.monthlyCost}
                    className="font-mono whitespace-nowrap"
                  >
                    {formatUsd(finding.monthlyCost)}
                  </td>
                  <td
                    data-value={finding.estimatedMonthlySavings}
                    className="font-mono font-bold text-[var(--savings)] whitespace-nowrap"
                  >
                    {formatUsd(finding.estimatedMonthlySavings)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
