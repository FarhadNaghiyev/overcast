import type { Metadata } from "next";
import { HeroSection } from "@/components/landing/HeroSection";
import { LandingExperienceProvider } from "@/components/landing/LandingExperienceProvider";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { PipelineBento } from "@/components/landing/PipelineBento";
import { RulesShowcase } from "@/components/landing/RulesShowcase";
import { SavingsSimulator } from "@/components/landing/SavingsSimulator";
import { SceneCanvasLoader } from "@/components/landing/SceneCanvasLoader";

export const metadata: Metadata = {
  title: "Overcast — Azure & AWS Bulud İsrafı Aşkarlama Platforması",
  description:
    "IAM icazəsi olmadan Azure Cost Management və AWS CUR CSV export-larını təhlil edərək qoşulmamış diskləri, boş Public IP-ləri və aşağı yüklü VM-ləri aşkarlayın.",
};

export default function LandingPage() {
  return (
    <div className="landing-theme relative min-h-screen w-full overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#34d399] focus:text-[#031911] focus:font-semibold focus:text-sm"
      >
        Əsas məzmuna keç
      </a>

      <LandingExperienceProvider>
        <SceneCanvasLoader />

        <div className="relative z-10 flex min-h-screen flex-col">
          <LandingHeader />

          <main id="main-content" className="flex-1">
            <HeroSection />
            <RulesShowcase />
            <SavingsSimulator />
            <PipelineBento />
          </main>

          <LandingFooter />
        </div>
      </LandingExperienceProvider>
    </div>
  );
}
