import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthForm } from "@/components/auth/AuthForm";
import { getAuthContext } from "@/lib/business/auth-service";

async function LoginGate() {
  await connection();
  let auth = null;
  try {
    auth = await getAuthContext();
  } catch {
    // Allow rendering the login form if DB check momentarily fails.
  }
  if (auth) {
    redirect("/dashboard");
  }
  return <AuthForm mode="login" />;
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
        >
          <div className="hidden lg:block lg:col-span-6 h-[32rem] rounded-3xl border border-[var(--border)] bg-[var(--surface)] animate-pulse" />
          <div className="lg:col-span-6 w-full max-w-[440px] mx-auto h-[27rem] rounded-3xl border border-[var(--border)] bg-[var(--surface)] animate-pulse" />
        </div>
      }
    >
      <LoginGate />
    </Suspense>
  );
}
