import type { CloudProvider, FindingCategory } from "@/lib/core/types";

export type RuleChapterId = "disk" | "ip" | "vm";

export interface HeroTelemetrySnapshot {
  sourceFile: string;
  providerLabel: string;
  totalMonthlyCost: number;
  totalMonthlySavings: number;
  annualSavings: number;
  wastePercent: string;
  findingCount: number;
}

export interface WasteRuleShowcaseItem {
  id: RuleChapterId;
  code: string;
  category: FindingCategory;
  title: string;
  subtitle: string;
  savingsBadge: string;
  accentHex: string;
  accentTextClass: string;
  accentBorderClass: string;
  accentBadgeClass: string;
  description: string;
  exampleResource: string;
  exampleType: string;
  exampleMonthlyCost: number;
  exampleMonthlySavings: number;
  exampleMetric: string;
  recommendation: string;
}

export interface SimulatorInput {
  provider: CloudProvider;
  monthlySpend: number;
  unattachedDisks: number;
  idleIps: number;
  oversizedVms: number;
}

export interface SimulatorEstimate {
  monthlySavings: number;
  annualSavings: number;
  wastePercent: number;
  diskSavings: number;
  ipSavings: number;
  vmSavings: number;
  totalFindings: number;
  aiPreview: string;
}

export interface PipelineStepItem {
  step: string;
  title: string;
  tag: string;
  description: string;
  highlights: readonly string[];
  accentClass: string;
}

export interface GuaranteeMetricItem {
  value: string;
  label: string;
  detail: string;
}

export const HERO_TELEMETRY: HeroTelemetrySnapshot = {
  sourceFile: "azure-prod-cost-export.csv",
  providerLabel: "Azure Cost Management",
  totalMonthlyCost: 4210.55,
  totalMonthlySavings: 406.05,
  annualSavings: 4872.6,
  wastePercent: "9.6%",
  findingCount: 3,
};

export const HERO_STRIP_METRICS: readonly string[] = [
  "0 IAM icazəsi tələb olunur",
  "20 MB-dək avtomatik Gzip CSV axını",
  "Azure Cost Management + AWS CUR dəstəyi",
  "Gemini & Claude AI FinOps xülasəsi",
];

export const WASTE_RULES: readonly WasteRuleShowcaseItem[] = [
  {
    id: "disk",
    code: "01",
    category: "UnattachedDisk",
    title: "Qoşulmamış Disklər",
    subtitle: "Managed Disk · Amazon EBS Volume",
    savingsBadge: "100% qənaət",
    accentHex: "#fbbf24",
    accentTextClass: "text-[#fbbf24]",
    accentBorderClass: "border-[#fbbf24]/45",
    accentBadgeClass: "bg-[#fbbf24]/12 text-[#fbbf24] border-[#fbbf24]/30",
    description:
      "VM və ya EC2 instansiyası silindikdən sonra belə saxlanılan boş disklər hər ay tam tariflə ödənilir. Overcast `ManagedBy` və `attached_to` sahələrini yoxlayaraq bağlı olmayan diskləri ayırır.",
    exampleResource: "orphan-backup-disk-01",
    exampleType: "Premium SSD P30 · Azure",
    exampleMonthlyCost: 170.6,
    exampleMonthlySavings: 170.6,
    exampleMetric: "attachedTo: boş · 2 sətir birləşdirilib",
    recommendation: "Snapshot götürüb diski silin.",
  },
  {
    id: "ip",
    code: "02",
    category: "IdlePublicIp",
    title: "Boş Public & Elastic IP-lər",
    subtitle: "Public IP · AWS Elastic IP",
    savingsBadge: "100% qənaət",
    accentHex: "#38bdf8",
    accentTextClass: "text-[#38bdf8]",
    accentBorderClass: "border-[#38bdf8]/45",
    accentBadgeClass: "bg-[#38bdf8]/12 text-[#38bdf8] border-[#38bdf8]/30",
    description:
      "Heç bir şəbəkə interfeysinə və ya yük balanslaşdırıcısına qoşulmayan statik IP ünvanları səssiz şəkildə aylıq xərc yaradır. Skan mühərriki bütün boş IP-ləri dərhal işarələyir.",
    exampleResource: "legacy-gw-ip / unused-nat-eip",
    exampleType: "Standard Static IP · Elastic IP",
    exampleMonthlyCost: 4.2,
    exampleMonthlySavings: 4.2,
    exampleMetric: "attachedTo: boş · dərhal azad edilə bilər",
    recommendation: "İstifadə olunmayan IP-ni azad edin.",
  },
  {
    id: "vm",
    code: "03",
    category: "OversizedVm",
    title: "Aşağı Yüklü VM & EC2",
    subtitle: "Virtual Machine · AmazonEC2 (CPU < 20%)",
    savingsBadge: "~50% qənaət",
    accentHex: "#fb7185",
    accentTextClass: "text-[#fb7185]",
    accentBorderClass: "border-[#fb7185]/45",
    accentBadgeClass: "bg-[#fb7185]/12 text-[#fb7185] border-[#fb7185]/30",
    description:
      "Orta CPU istifadəsi 20%-dən aşağı olan iri compute instansiyaları büdcənin ən böyük sızma nöqtəsidir. Overcast bir pillə kiçik SKU ölçüsünə keçidlə 50% qənaəti hesablayır.",
    exampleResource: "analytics-worker-01",
    exampleType: "Standard_D8s_v5 · Virtual Machine",
    exampleMonthlyCost: 640.0,
    exampleMonthlySavings: 320.0,
    exampleMetric: "Orta CPU: 6.4% (< 20% həddi)",
    recommendation: "Bir kiçik ölçüyə (SKU) keçin.",
  },
];

export const SIMULATOR_PRESETS: Record<CloudProvider, SimulatorInput> = {
  azure: {
    provider: "azure",
    monthlySpend: 12400,
    unattachedDisks: 6,
    idleIps: 8,
    oversizedVms: 4,
  },
  aws: {
    provider: "aws",
    monthlySpend: 18500,
    unattachedDisks: 9,
    idleIps: 11,
    oversizedVms: 6,
  },
};

const UNIT_COSTS: Record<
  CloudProvider,
  { disk: number; ip: number; vmMonthly: number }
> = {
  azure: {
    disk: 138.0,
    ip: 4.2,
    vmMonthly: 475.0,
  },
  aws: {
    disk: 94.0,
    ip: 3.65,
    vmMonthly: 520.0,
  },
};

export function calculateFinOpsEstimate(input: SimulatorInput): SimulatorEstimate {
  const unit = UNIT_COSTS[input.provider];
  const diskSavings = Math.round(input.unattachedDisks * unit.disk * 100) / 100;
  const ipSavings = Math.round(input.idleIps * unit.ip * 100) / 100;
  const vmSavings =
    Math.round(input.oversizedVms * unit.vmMonthly * 0.5 * 100) / 100;

  const rawSavings = diskSavings + ipSavings + vmSavings;
  const monthlySavings = Math.min(
    Math.round(rawSavings * 100) / 100,
    input.monthlySpend
  );
  const annualSavings = Math.round(monthlySavings * 12 * 100) / 100;
  const wastePercent =
    input.monthlySpend > 0
      ? Math.round((monthlySavings / input.monthlySpend) * 1000) / 10
      : 0;
  const totalFindings =
    input.unattachedDisks + input.idleIps + input.oversizedVms;

  const providerName =
    input.provider === "azure" ? "Azure Cost Management" : "AWS CUR";

  const dominantDriver =
    vmSavings >= diskSavings && vmSavings >= ipSavings
      ? "aşağı yüklü VM/EC2 ölçülərinin kiçildilməsi"
      : diskSavings >= ipSavings
        ? "qoşulmamış disklərin təmizlənməsi"
        : "boş Public IP-lərin azad edilməsi";

  const aiPreview =
    totalFindings === 0
      ? `${providerName} üzrə seçilmiş konfiqurasiyada aktiv israf tapıntısı yoxdur. Resurs istifadəsi optimal səviyyədədir.`
      : `${providerName} hesab-fakturasında ${totalFindings} israfçı resurs üzrə aylıq $${monthlySavings.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (illik $${annualSavings.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) qənaət potensialı aşkarlandı. Əsas qənaət mənbəyi ${dominantDriver}dır. Snapshot ehtiyat nüsxəsindən sonra qoşulmamış resursların silinməsi ilk 48 saatda dərhal effekt verir.`;

  return {
    monthlySavings,
    annualSavings,
    wastePercent,
    diskSavings,
    ipSavings,
    vmSavings,
    totalFindings,
    aiPreview,
  };
}

export const PIPELINE_STEPS: readonly PipelineStepItem[] = [
  {
    step: "01",
    title: "Sıfır İcazəli CSV & Gzip Axını",
    tag: "Browser CompressionStream",
    description:
      "Bulud hesabınıza IAM rolu və ya read-only API açarı qoşmağa ehtiyac yoxdur. 256 KB-dan böyük CSV faylları brauzerdə gzip ilə sıxılaraq saniyələr içində təhlükəsiz yüklənir.",
    highlights: [
      "20 MB-dək Azure & AWS CSV",
      "Avtomatik provayder və başlıq tanınması",
      "Sürüşdür-burax və nümunə şablonlar",
    ],
    accentClass: "text-[#38bdf8]",
  },
  {
    step: "02",
    title: "ResourceId Aqreqasiyası & 3 Qayda",
    tag: "Deterministic Engine",
    description:
      "Eyni resursa aid çoxsətirli xərc qeydləri unikal ResourceId üzrə birləşdirilir, sonra 3 deterministik FinOps qaydası ilə aylıq və illik qənaət dəqiq hesablanır.",
    highlights: [
      "UnattachedDisk & IdlePublicIp → 100%",
      "OversizedVm (CPU < 20%) → 50%",
      "Qənaətə görə avtomatik sıralama",
    ],
    accentClass: "text-[#fbbf24]",
  },
  {
    step: "03",
    title: "AI FinOps Xülasəsi & Hesabat",
    tag: "Gemini 2.5 · Claude Haiku · MongoDB",
    description:
      "Tapıntılar əsasında Azərbaycan dilində icraçı AI xülasəsi hazırlanır, nəticələr MongoDB-də saxlanılır və bir kliklə JSON hesabatı kimi ixrac olunur.",
    highlights: [
      "AIza açarı → Gemini 2.5 Flash",
      "Anthropic açarı → Claude Haiku 4.5",
      "Skan tarixçəsi və filtrələnən cədvəl",
    ],
    accentClass: "text-[#34d399]",
  },
];

export const GUARANTEE_METRICS: readonly GuaranteeMetricItem[] = [
  {
    value: "0",
    label: "IAM & API İcazəsi",
    detail: "Yalnız ixrac edilmiş xərc CSV faylı kifayətdir",
  },
  {
    value: "20 MB",
    label: "Gzip CSV Limiti",
    detail: "Brauzer daxili axın sıxışdırması ilə sürətli analiz",
  },
  {
    value: "3 Qayda",
    label: "Deterministik Mühərrik",
    detail: "Disk, Public IP və CPU < 20% VM yoxlaması",
  },
  {
    value: "Azure + AWS",
    label: "Vahid FinOps Modeli",
    detail: "Cost Management və CUR sütunlarını avtomatik oxuyur",
  },
];
