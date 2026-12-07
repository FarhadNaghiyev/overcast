"use client";

import type { ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";

interface AppShellProps {
  children: ReactNode;
  dashboardHeader: ReactNode;
  dashboardFooter: ReactNode;
}

/**
 * Isolates the full-bleed dark landing page ("/"), standalone light-mode
 * auth pages ("/login", "/signup"), and the light-mode FinOps dashboard shell.
 */
export function AppShell({
  children,
  dashboardHeader,
  dashboardFooter,
}: AppShellProps) {
  const segment = useSelectedLayoutSegment();

  if (segment === null) {
    return <>{children}</>;
  }

  if (segment === "login" || segment === "signup") {
    return (
      <main className="flex-1 flex flex-col justify-center w-full px-4 sm:px-6 py-10">
        {children}
      </main>
    );
  }

  return (
    <>
      {dashboardHeader}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      {dashboardFooter}
    </>
  );
}
