import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Overcast — Bulud Xərcləri və FinOps Analizi",
  description:
    "Azure və AWS xərc CSV export-larını təhlil edərək qoşulmamış diskləri, boş Public IP-ləri və həddindən artıq böyük VM-ləri aşkarlayan FinOps platforması.",
};

export const viewport: Viewport = {
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="az"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Navbar />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--muted)]">
            <span>
              Overcast FinOps — Azure &amp; AWS bulud israfı aşkarlama sistemi
            </span>
            <div className="flex items-center gap-4">
              <a
                href="/api/scans"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--foreground)] underline-offset-4 hover:underline"
              >
                API: /api/scans
              </a>
              <a
                href="/actuator/health"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--foreground)] underline-offset-4 hover:underline"
              >
                Sağlamlıq: /actuator/health
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
