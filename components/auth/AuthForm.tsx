"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CloudLightning,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";

interface AuthFormProps {
  mode: "login" | "signup";
}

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
      setError("Serverlə əlaqə qurmaq mümkün olmadı.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      <div className="text-center space-y-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 font-semibold text-base tracking-tight text-[var(--foreground)]"
        >
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
            <CloudLightning className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold">Overcast FinOps</span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">
          {isSignup ? "Hesab və Təşkilat Yaradın" : "İdarə Panelinə Daxil Olun"}
        </h1>
        <p className="text-sm text-[var(--muted)]">
          {isSignup
            ? "Qeydiyyatdan keçin, ilk təşkilatınızı yaradın və bulud israfını təhlil edin."
            : "Şəxsi skan tarixçənizə və təşkilatlarınıza daxil olun."}
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 shadow-sm space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--danger)]/35 bg-red-50 px-3.5 py-2.5 text-sm text-[var(--danger)] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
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
                  className="w-full min-h-11 pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-sm text-[var(--foreground)]"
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
                className="w-full min-h-11 pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-sm text-[var(--foreground)]"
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
                  className="w-full min-h-11 pl-10 pr-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-sm text-[var(--foreground)]"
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
                className="w-full min-h-11 pl-10 pr-11 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-sm text-[var(--foreground)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Şifrəni gizlət" : "Şifrəni göstər"}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)]"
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
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-12 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer"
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

      <p className="text-center text-[11px] text-[var(--muted)]">
        Hesabatlar məxfilik üçün serverdə maksimum 24 saat saxlanılır və avtomatik silinir.
      </p>
    </div>
  );
}
