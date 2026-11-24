using Microsoft.EntityFrameworkCore;
using Overcast.Core.Entities;
using Overcast.DAL.Context;

namespace Overcast.DAL.Seed;

public static class DemoSeeder
{
    public static readonly Guid DemoScanId = Guid.Parse("00000000-0000-0000-0000-00000000de40");

    public static async Task SeedAsync(AppDbContext db)
    {
        if (await db.Scans.AnyAsync(s => s.Id == DemoScanId)) return;

        var scan = new Scan
        {
            Id = DemoScanId, FileName = "demo-azure-cost-export.csv", Provider = "azure",
            TotalMonthlyCost = 4210.55m,
            AiSummary = "Demo: 3 növ israfçı resurs tapıldı. Ən böyük qənaət oversized VM-lərdədir.",
            Findings =
            {
                new Finding { ResourceId="/subscriptions/demo/disks/old-data-disk", ResourceName="old-data-disk", ResourceType="Managed Disk", Category=FindingCategory.UnattachedDisk, Reason="Disk heç bir VM-ə qoşulmayıb.", Recommendation="Snapshot götürüb silin.", MonthlyCost=122.40m, EstimatedMonthlySavings=122.40m },
                new Finding { ResourceId="/subscriptions/demo/publicIPs/idle-ip-1", ResourceName="idle-ip-1", ResourceType="Public IP", Category=FindingCategory.IdlePublicIp, Reason="Public IP istifadə olunmur.", Recommendation="IP-ni azad edin.", MonthlyCost=3.65m, EstimatedMonthlySavings=3.65m },
                new Finding { ResourceId="/subscriptions/demo/vms/big-vm-01", ResourceName="big-vm-01", ResourceType="Virtual Machine", Category=FindingCategory.OversizedVm, Reason="Orta CPU 7%.", Recommendation="Standard_D4s_v5 -> D2s_v5.", MonthlyCost=560.00m, EstimatedMonthlySavings=280.00m },
            }
        };
        scan.TotalMonthlySavings = scan.Findings.Sum(f => f.EstimatedMonthlySavings);
        db.Scans.Add(scan);
        await db.SaveChangesAsync();
    }
}
