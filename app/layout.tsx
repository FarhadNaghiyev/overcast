import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Manrope } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const manrope = Manrope({
  variable: "--font-display",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Overcast — Bulud Xərcləri və FinOps Analizi",
  description:
    "Azure və AWS xərc CSV export-larını təhlil edərək qoşulmamış diskləri, boş Public IP-ləri və həddindən artıq böyük VM-ləri aşkarlayan FinOps platforması.",
};

export const viewport: Viewport = {
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const dashboardFooter = (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <span>
          Overcast FinOps — Azure &amp; AWS bulud israfı aşkarlama sistemi
        </span>
      </div>
    </footer>
  );

  return (
    <html
      lang="az"
      className={`${geistSans.variable} ${geistMono.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Suspense
          fallback={
            <>
              <Navbar />
              <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {children}
              </main>
              {dashboardFooter}
            </>
          }
        >
          <AppShell
            dashboardHeader={<Navbar />}
            dashboardFooter={dashboardFooter}
          >
            {children}
          </AppShell>
        </Suspense>
      </body>
    </html>
  );
}
