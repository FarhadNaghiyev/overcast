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
 * auth pages ("/login", "/signup"), and the light-mode SaaS Sidebar FinOps workbench.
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
      <main className="min-h-screen flex-1 flex flex-col justify-center w-full px-4 sm:px-6 lg:px-10 py-10 dashboard-canvas">
        {children}
      </main>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row dashboard-canvas">
      {dashboardHeader}
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-9">
          {children}
        </main>
        {dashboardFooter}
      </div>
    </div>
  );
}
