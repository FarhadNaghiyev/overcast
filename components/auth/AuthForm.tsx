"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CloudLightning,
  Cpu,
  Eye,
  EyeOff,
  Globe,
  HardDrive,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  TrendingDown,
  User,
} from "lucide-react";
import { SavingsRing } from "@/components/ui/SavingsRing";
import { TiltCard } from "@/components/ui/TiltCard";

interface AuthFormProps {
  mode: "login" | "signup";
}

const FINOPS_RULES_PREVIEW = [
  {
    code: "01",
    label: "Qoşulmamış disk",
    impact: "100%",
    icon: HardDrive,
    badgeClass: "bg-amber-50 text-[var(--warning)] border-amber-200/80",
  },
  {
    code: "02",
    label: "Boş Public IP",
    impact: "100%",
    icon: Globe,
    badgeClass: "bg-[var(--secondary-soft)] text-[var(--secondary)] border-sky-200/80",
  },
  {
    code: "03",
    label: "Böyük VM (CPU < 20%)",
    impact: "~50%",
    icon: Cpu,
    badgeClass: "bg-rose-50 text-[var(--danger)] border-rose-200/80",
  },
] as const;

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";

  const nameId = useId();
  const emailId = useId();
  const orgId = useId();
  const passwordId = useId();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (isSignup) {
      if (name.trim().length < 2) {
        setError("Ad və soyad ən azı 2 simvol olmalıdır.");
        return;
      }
      if (organizationName.trim().length < 2) {
        setError("Təşkilat adı ən azı 2 simvol olmalıdır.");
        return;
      }
      if (password.length < 8) {
        setError("Şifrə ən azı 8 simvoldan ibarət olmalıdır.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login";
      const body = isSignup
        ? { name, email, password, organizationName }
        : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setError(payload?.error || "Əməliyyat zamanı xəta baş verdi.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(
        "Bağlantı zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
      {/* Left Daylight Spatial Telemetry Showcase */}
      <aside className="hidden lg:block lg:col-span-6">
        <TiltCard
          maxTilt={2.6}
          className="bento-card rounded-3xl p-8 xl:p-9 relative"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#38bdf8]"
          />

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-3 font-semibold tracking-tight text-[var(--foreground)]"
              >
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#10b981] to-[#047857] text-white shadow-[0_6px_16px_-4px_rgba(16,185,129,0.45)]">
                  <CloudLightning className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="font-display font-extrabold text-lg">
                    Overcast
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                    FINOPS WORKBENCH
                  </span>
                </span>
              </Link>

              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)]/75 text-xs font-medium text-[var(--muted)] hover:text-[var(--accent)] hover:border-emerald-200 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Ana səhifə
              </Link>
            </div>

            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-200 bg-[var(--accent-soft)] text-[11px] font-mono font-semibold text-[var(--accent)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-bright)]" />
                AZURE COST MANAGEMENT · AWS CUR
              </span>

              <h2 className="font-display text-3xl font-extrabold tracking-tight leading-[1.15] text-[var(--foreground)]">
                Bulud xərcindəki{" "}
                <span className="text-[var(--accent)]">gizli israfı</span>{" "}
                saniyələr içində görün.
              </h2>

              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Heç bir bulud açarı və ya IAM icazəsi tələb etmədən yalnız CSV
                hesab-faktura export-unu yükləyin və aylıq qənaəti dərhal əldə
                edin.
              </p>
            </div>

            {/* Interactive-Style Daylight Telemetry Preview */}
            <div className="bento-hero-emerald rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <SavingsRing
                  percent={36.0}
                  size={92}
                  strokeWidth={9}
                  label="İsraf"
                />
                <div className="space-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--savings)]">
                    <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                    Nümunə aylıq qənaət
                  </span>
                  <div className="font-display text-2xl font-extrabold font-mono tabular-nums-mono text-[var(--savings)]">
                    $904.10 / ay
                  </div>
                  <p className="text-[11px] text-[var(--muted)] truncate">
                    azure-enterprise-production.csv · 6 tapıntı
                  </p>
                </div>
              </div>
            </div>

            {/* 3 FinOps Rules Preview */}
            <div className="grid grid-cols-3 gap-2.5">
              {FINOPS_RULES_PREVIEW.map((rule) => {
                const Icon = rule.icon;
                return (
                  <div
                    key={rule.code}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/55 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border ${rule.badgeClass}`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[var(--accent)]">
                        {rule.impact}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-[var(--foreground)] leading-snug">
                      {rule.label}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--muted)] pt-1 border-t border-[var(--border)]">
              <ShieldCheck
                className="w-4 h-4 text-[var(--accent)] shrink-0"
                aria-hidden="true"
              />
              <span>IAM açarı tələb olunmur · 24 saatlıq avtomatik silinmə</span>
            </div>
          </div>
        </TiltCard>
      </aside>

      {/* Right Elevated Auth Card */}
      <div className="lg:col-span-6 w-full max-w-[440px] mx-auto space-y-5">
        <div className="lg:hidden flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-[var(--foreground)]"
          >
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#10b981] to-[#047857] text-white shadow-sm">
              <CloudLightning className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-extrabold">
              Overcast
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--accent)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Ana səhifə
          </Link>
        </div>

        <div className="bento-card rounded-3xl overflow-hidden">
          <div
            aria-hidden="true"
            className="h-1 w-full bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#38bdf8]"
          />

          <div className="p-7 sm:p-9 space-y-6">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--accent)]">
                {isSignup ? "Yeni Hesab" : "Təhlükəsiz Giriş"}
              </span>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--foreground)]">
                {isSignup
                  ? "Hesab və Təşkilat Yaradın"
                  : "İdarə Panelinə Daxil Olun"}
              </h1>
              <p className="text-sm text-[var(--muted)]">
                {isSignup
                  ? "Qeydiyyatdan keçin, ilk təşkilatınızı yaradın və bulud israfını təhlil edin."
                  : "Şəxsi skan tarixçənizə və təşkilatlarınıza daxil olun."}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--danger)]/30 bg-rose-50 px-3.5 py-2.5 text-sm text-[var(--danger)] flex items-start gap-2"
              >
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignup && (
                <div className="space-y-1.5">
                  <label
                    htmlFor={nameId}
                    className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
                  >
                    Ad və soyad
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id={nameId}
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aysel Məmmədova"
                      className="w-full min-h-11 pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/75 text-sm text-[var(--foreground)] focus:bg-[var(--surface)] focus:border-[var(--accent)] transition-colors"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor={emailId}
                  className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
                >
                  E-poçt ünvanı
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id={emailId}
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full min-h-11 pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/75 text-sm text-[var(--foreground)] focus:bg-[var(--surface)] focus:border-[var(--accent)] transition-colors"
                  />
                </div>
              </div>

              {isSignup && (
                <div className="space-y-1.5">
                  <label
                    htmlFor={orgId}
                    className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
                  >
                    Təşkilat adı
                  </label>
                  <div className="relative">
                    <Building2
                      className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id={orgId}
                      name="organizationName"
                      type="text"
                      required
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="Acme Cloud FinOps"
                      className="w-full min-h-11 pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/75 text-sm text-[var(--foreground)] focus:bg-[var(--surface)] focus:border-[var(--accent)] transition-colors"
                    />
                  </div>
                  <p className="text-[11px] text-[var(--muted)]">
                    Qeydiyyatdan sonra bu təşkilata e-poçtla əlavə üzvlər dəvət edə bilərsiniz.
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor={passwordId}
                  className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
                >
                  Şifrə
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id={passwordId}
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete={isSignup ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ən azı 8 simvol"
                    className="w-full min-h-11 pl-10 pr-11 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/75 text-sm text-[var(--foreground)] focus:bg-[var(--surface)] focus:border-[var(--accent)] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Şifrəni gizlət" : "Şifrəni göstər"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-emerald-primary w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-12 rounded-xl font-semibold text-sm disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Gözləyin...
                  </>
                ) : (
                  <>
                    {isSignup ? "Hesabı və təşkilatı yarat" : "Daxil ol"}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-[var(--border)] text-center text-xs text-[var(--muted)]">
              {isSignup ? (
                <>
                  Artıq hesabınız var?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-[var(--accent)] hover:underline"
                  >
                    Daxil olun
                  </Link>
                </>
              ) : (
                <>
                  Hələ hesabınız yoxdur?{" "}
                  <Link
                    href="/signup"
                    className="font-semibold text-[var(--accent)] hover:underline"
                  >
                    Qeydiyyatdan keçin
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-[var(--muted)]">
          Hesabatlar məxfilik üçün maksimum 24 saat saxlanılır və avtomatik silinir.
        </p>
      </div>
    </div>
  );
}
