"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Loader2,
  MailPlus,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import type { OrganizationDto } from "@/lib/core/types";
import { formatDateTimeAz } from "@/lib/ui/format";

interface OrganizationsManagerProps {
  initialOrganizations: OrganizationDto[];
  initialActiveOrganizationId: string | null;
  currentUserEmail: string;
}

export function OrganizationsManager({
  initialOrganizations,
  initialActiveOrganizationId,
  currentUserEmail,
}: OrganizationsManagerProps) {
  const router = useRouter();
  const newOrgInputId = useId();

  const [organizations, setOrganizations] =
    useState<OrganizationDto[]>(initialOrganizations);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(
    initialActiveOrganizationId
  );

  const [newOrgName, setNewOrgName] = useState("");
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [orgFormMessage, setOrgFormMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [inviteInputs, setInviteInputs] = useState<Record<string, string>>({});
  const [busyOrgId, setBusyOrgId] = useState<string | null>(null);
  const [memberMessages, setMemberMessages] = useState<
    Record<string, { type: "error" | "success"; text: string }>
  >({});

  async function handleCreateOrg(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = newOrgName.trim();
    if (trimmed.length < 2) {
      setOrgFormMessage({
        type: "error",
        text: "Təşkilat adı ən azı 2 simvol olmalıdır.",
      });
      return;
    }

    setCreatingOrg(true);
    setOrgFormMessage(null);
    try {
      const res = await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      const payload = (await res.json().catch(() => null)) as {
        organization?: OrganizationDto;
        activeOrganizationId?: string;
        error?: string;
      } | null;

      if (!res.ok || !payload?.organization) {
        setOrgFormMessage({
          type: "error",
          text: payload?.error || "Təşkilat yaradıla bilmədi.",
        });
        return;
      }

      setOrganizations((prev) => [...prev, payload.organization!]);
      setActiveOrgId(payload.activeOrganizationId ?? payload.organization.id);
      setNewOrgName("");
      setOrgFormMessage({
        type: "success",
        text: `“${payload.organization.name}” yaradıldı və aktiv təşkilat seçildi.`,
      });
      router.refresh();
    } catch {
      setOrgFormMessage({
        type: "error",
        text: "Bağlantı zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.",
      });
    } finally {
      setCreatingOrg(false);
    }
  }

  async function handleSetActive(orgId: string) {
    setBusyOrgId(orgId);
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
      if (res.ok) {
        setActiveOrgId(orgId);
        router.refresh();
      }
    } finally {
      setBusyOrgId(null);
    }
  }

  async function handleAddMember(
    e: React.FormEvent<HTMLFormElement>,
    orgId: string
  ) {
    e.preventDefault();
    const email = (inviteInputs[orgId] ?? "").trim();
    if (!email) {
      setMemberMessages((prev) => ({
        ...prev,
        [orgId]: { type: "error", text: "E-poçt ünvanını daxil edin." },
      }));
      return;
    }

    setBusyOrgId(orgId);
    setMemberMessages((prev) => {
      const copy = { ...prev };
      delete copy[orgId];
      return copy;
    });

    try {
      const res = await fetch(`/api/organizations/${orgId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      const payload = (await res.json().catch(() => null)) as {
        organization?: OrganizationDto;
        error?: string;
      } | null;

      if (!res.ok || !payload?.organization) {
        setMemberMessages((prev) => ({
          ...prev,
          [orgId]: {
            type: "error",
            text: payload?.error || "İstifadəçi əlavə edilə bilmədi.",
          },
        }));
        return;
      }

      setOrganizations((prev) =>
        prev.map((o) => (o.id === orgId ? payload.organization! : o))
      );
      setInviteInputs((prev) => ({ ...prev, [orgId]: "" }));
      setMemberMessages((prev) => ({
        ...prev,
        [orgId]: {
          type: "success",
          text: `${email.toLowerCase()} təşkilata əlavə edildi. İstifadəçinin panelində görünəcək.`,
        },
      }));
      router.refresh();
    } catch {
      setMemberMessages((prev) => ({
        ...prev,
        [orgId]: {
          type: "error",
          text: "Bağlantı zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.",
        },
      }));
    } finally {
      setBusyOrgId(null);
    }
  }

  async function handleRemoveMember(orgId: string, email: string) {
    setBusyOrgId(orgId);
    try {
      const res = await fetch(`/api/organizations/${orgId}/members`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      const payload = (await res.json().catch(() => null)) as {
        organization?: OrganizationDto;
        error?: string;
      } | null;

      if (!res.ok || !payload?.organization) {
        setMemberMessages((prev) => ({
          ...prev,
          [orgId]: {
            type: "error",
            text: payload?.error || "Üzv silinə bilmədi.",
          },
        }));
        return;
      }

      setOrganizations((prev) =>
        prev.map((o) => (o.id === orgId ? payload.organization! : o))
      );
      router.refresh();
    } finally {
      setBusyOrgId(null);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Sticky Create Organization Studio */}
      <section className="lg:col-span-4 lg:sticky lg:top-8 bento-card rounded-3xl overflow-hidden">
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#38bdf8]"
        />
        <div className="p-6 space-y-4">
          <div className="space-y-1">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--accent)]">
              Yeni İş Sahəsi
            </span>
            <h2 className="font-display text-lg font-extrabold tracking-tight">
              Yeni təşkilat yarat
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              Komandanız və ya müştəri layihələriniz üçün ayrı təşkilat yaradın və e-poçt ünvanı ilə üzvlər əlavə edin.
            </p>
          </div>

          <form onSubmit={handleCreateOrg} className="space-y-3">
            <div>
              <label htmlFor={newOrgInputId} className="sr-only">
                Yeni təşkilat adı
              </label>
              <input
                id={newOrgInputId}
                type="text"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="Məs: FinOps Europe Team"
                minLength={2}
                maxLength={80}
                required
                className="w-full min-h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/75 text-sm text-[var(--foreground)] focus:bg-[var(--surface)] focus:border-[var(--accent)] transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={creatingOrg}
              className="btn-emerald-primary w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {creatingOrg ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
              Təşkilat yarat
            </button>
          </form>

          {orgFormMessage && (
            <p
              role="status"
              className={`inline-flex items-start gap-2 text-xs font-medium ${
                orgFormMessage.type === "error"
                  ? "text-[var(--danger)]"
                  : "text-[var(--savings)]"
              }`}
            >
              {orgFormMessage.type === "error" ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{orgFormMessage.text}</span>
            </p>
          )}
        </div>
      </section>

      {/* Right Organizations List */}
      <section className="lg:col-span-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold tracking-tight">
            Təşkilatlarım ({organizations.length})
          </h2>
          <span className="text-xs text-[var(--muted)]">
            Hesab: {currentUserEmail}
          </span>
        </div>

        <div className="grid gap-5">
          {organizations.map((org) => {
            const isOwner = org.role === "owner";
            const isActive = org.id === activeOrgId;
            const isBusy = busyOrgId === org.id;
            const feedback = memberMessages[org.id];
            const monogram = org.name.trim().slice(0, 2).toUpperCase() || "OR";

            return (
              <article
                key={org.id}
                className={`bento-card rounded-3xl overflow-hidden ${
                  isActive ? "border-emerald-400/70" : ""
                }`}
              >
                {isActive && (
                  <div
                    aria-hidden="true"
                    className="h-1 w-full bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#38bdf8]"
                  />
                )}
                <div className="p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
                    <div className="flex items-start gap-3.5">
                      <span
                        aria-hidden="true"
                        className={`inline-flex items-center justify-center w-11 h-11 rounded-2xl border font-display text-sm font-extrabold shrink-0 ${
                          isActive
                            ? "bg-[var(--accent-soft)] border-emerald-200 text-[var(--accent)]"
                            : "bg-[var(--surface-subtle)] border-[var(--border)] text-[var(--muted)]"
                        }`}
                      >
                        {monogram}
                      </span>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Building2
                            className="w-4 h-4 text-[var(--accent)]"
                            aria-hidden="true"
                          />
                          <h3 className="font-display text-lg font-extrabold">
                            {org.name}
                          </h3>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                              isOwner
                                ? "bg-[var(--secondary-soft)] text-[var(--secondary)] border-sky-200/80"
                                : "bg-[var(--accent-soft)] text-[var(--savings)] border-emerald-200/80"
                            }`}
                          >
                            {isOwner ? "Sahib" : "Üzv (dəvət edilib)"}
                          </span>
                          {isActive && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-soft)] text-[var(--savings)] border border-emerald-200">
                              <Check className="w-3 h-3" aria-hidden="true" />
                              Aktiv
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--muted)]">
                          Yaradılıb:{" "}
                          <time dateTime={org.createdAt} suppressHydrationWarning>
                            {formatDateTimeAz(org.createdAt)}
                          </time>{" "}
                          · {org.memberCount} üzv
                        </p>
                      </div>
                    </div>

                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => handleSetActive(org.id)}
                        disabled={isBusy}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer disabled:opacity-60 shrink-0"
                      >
                        Aktiv təşkilat seç
                      </button>
                    )}
                  </div>

                {/* Add Member by Email (Owner Only) */}
                {isOwner ? (
                  <form
                    onSubmit={(e) => handleAddMember(e, org.id)}
                    className="space-y-2"
                  >
                    <label
                      htmlFor={`invite-${org.id}`}
                      className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
                    >
                      E-poçt ilə istifadəçi əlavə et
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id={`invite-${org.id}`}
                        type="email"
                        required
                        value={inviteInputs[org.id] ?? ""}
                        onChange={(e) =>
                          setInviteInputs((prev) => ({
                            ...prev,
                            [org.id]: e.target.value,
                          }))
                        }
                        placeholder="colleague@company.com"
                        className="flex-1 min-h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-sm text-[var(--foreground)]"
                      />
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="btn-emerald-primary inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-11 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60 shrink-0"
                      >
                        {isBusy ? (
                          <Loader2
                            className="w-4 h-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <MailPlus className="w-4 h-4" aria-hidden="true" />
                        )}
                        İstifadəçi əlavə et
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-xs text-[var(--muted)] bg-[var(--surface-subtle)] rounded-xl px-3.5 py-2.5 border border-[var(--border)]">
                    Siz bu təşkilata e-poçt ünvanınızla əlavə edilmisiniz. Aktiv seçərək bu təşkilat altında öz skanlarınızı apara bilərsiniz.
                  </p>
                )}

                {feedback && (
                  <p
                    role="status"
                    className={`inline-flex items-center gap-2 text-xs font-medium ${
                      feedback.type === "error"
                        ? "text-[var(--danger)]"
                        : "text-[var(--savings)]"
                    }`}
                  >
                    {feedback.type === "error" ? (
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    {feedback.text}
                  </p>
                )}

                {/* Member List */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)]">
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    Təşkilat üzvləri
                  </div>
                  <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/50">
                    {org.members.map((member) => (
                      <li
                        key={member.email}
                        className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                          <span
                            aria-hidden="true"
                            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-br from-emerald-500/85 to-sky-500/85 text-white text-[10px] font-bold shrink-0"
                          >
                            {member.email.slice(0, 1).toUpperCase()}
                          </span>
                          <span className="font-mono font-medium text-[var(--foreground)] truncate">
                            {member.email}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[11px] font-medium">
                            {member.role === "owner" ? "Sahib" : "Üzv"}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              member.status === "active"
                                ? "bg-emerald-500/10 text-[var(--savings)]"
                                : "bg-amber-500/15 text-[var(--warning)]"
                            }`}
                          >
                            {member.status === "active"
                              ? "Aktiv"
                              : "Qeydiyyat gözləyir"}
                          </span>
                        </div>

                        {isOwner && member.role !== "owner" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveMember(org.id, member.email)
                            }
                            disabled={isBusy}
                            aria-label={`${member.email} üzvünü sil`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Sil
                          </button>
                        )}
                      </li>
                    ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
