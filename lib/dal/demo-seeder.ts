import crypto from "node:crypto";
import type { Db } from "mongodb";
import type { ScanDocument } from "../core/types";
import { roundCurrency } from "../core/types";

export const DEMO_SCAN_ID = "00000000-0000-0000-0000-00000000de40";

export async function seedDemoScan(db: Db): Promise<void> {
  const scans = db.collection<ScanDocument>("scans");
  const existing = await scans.findOne(
    { id: DEMO_SCAN_ID },
    { projection: { _id: 1 } }
  );
  if (existing) return;

  const findings: ScanDocument["findings"] = [
    {
      id: crypto.randomUUID(),
      resourceId: "/subscriptions/demo/disks/old-data-disk",
      resourceName: "old-data-disk",
      resourceType: "Managed Disk",
      category: "UnattachedDisk",
      reason: "Disk heç bir VM-ə qoşulmayıb.",
      recommendation: "Snapshot götürüb silin.",
      monthlyCost: 122.4,
      estimatedMonthlySavings: 122.4,
    },
    {
      id: crypto.randomUUID(),
      resourceId: "/subscriptions/demo/publicIPs/idle-ip-1",
      resourceName: "idle-ip-1",
      resourceType: "Public IP",
      category: "IdlePublicIp",
      reason: "Public IP istifadə olunmur.",
      recommendation: "IP-ni azad edin.",
      monthlyCost: 3.65,
      estimatedMonthlySavings: 3.65,
    },
    {
      id: crypto.randomUUID(),
      resourceId: "/subscriptions/demo/vms/big-vm-01",
      resourceName: "big-vm-01",
      resourceType: "Virtual Machine",
      category: "OversizedVm",
      reason: "Orta CPU 7%.",
      recommendation: "Standard_D4s_v5 -> D2s_v5.",
      monthlyCost: 560.0,
      estimatedMonthlySavings: 280.0,
    },
  ];

  const totalMonthlySavings = roundCurrency(
    findings.reduce((sum, item) => sum + item.estimatedMonthlySavings, 0)
  );

  const demoScan: ScanDocument = {
    id: DEMO_SCAN_ID,
    fileName: "demo-azure-cost-export.csv",
    provider: "azure",
    createdAt: new Date(),
    totalMonthlyCost: 4210.55,
    totalMonthlySavings,
    aiSummary:
      "Demo: 3 növ israfçı resurs tapıldı. Ən böyük qənaət oversized VM-lərdədir.",
    findings,
  };

  try {
    await scans.insertOne(demoScan);
  } catch (err: unknown) {
    // Ignore duplicate key error (11000) in case of concurrent cold-start seeding.
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      return;
    }
    throw err;
  }
}
