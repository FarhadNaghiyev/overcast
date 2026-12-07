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
          className="w-full max-w-md mx-auto h-[26rem] rounded-2xl border border-[var(--border)] bg-[var(--surface)] animate-pulse"
        />
      }
    >
      <LoginGate />
    </Suspense>
  );
}
