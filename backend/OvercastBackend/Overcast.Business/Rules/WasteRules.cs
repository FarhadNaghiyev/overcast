using Overcast.Core.DTOs;
using Overcast.Core.Interfaces;
using Overcast.Core.Entities;

namespace Overcast.Business.Rules;

public class UnattachedDiskRule : IWasteRule
{
    public Finding? Evaluate(CostRecord r)
    {
        var isDisk = r.ResourceType.Contains("disk", StringComparison.OrdinalIgnoreCase)
                  || r.ResourceType.Contains("volume", StringComparison.OrdinalIgnoreCase);
        if (!isDisk || !string.IsNullOrWhiteSpace(r.AttachedTo)) return null;

        return new Finding
        {
            ResourceId = r.ResourceId, ResourceName = r.ResourceName, ResourceType = r.ResourceType,
            Category = FindingCategory.UnattachedDisk,
            Reason = "Disk heç bir VM-ə qoşulmayıb, amma ödəniş davam edir.",
            Recommendation = "Snapshot götürüb diski silin.",
            MonthlyCost = r.MonthlyCost, EstimatedMonthlySavings = r.MonthlyCost
        };
    }
}

public class IdlePublicIpRule : IWasteRule
{
    public Finding? Evaluate(CostRecord r)
    {
        var isIp = r.ResourceType.Contains("public ip", StringComparison.OrdinalIgnoreCase)
                || r.ResourceType.Contains("publicip", StringComparison.OrdinalIgnoreCase)
                || r.ResourceType.Contains("elastic ip", StringComparison.OrdinalIgnoreCase);
        if (!isIp || !string.IsNullOrWhiteSpace(r.AttachedTo)) return null;

        return new Finding
        {
            ResourceId = r.ResourceId, ResourceName = r.ResourceName, ResourceType = r.ResourceType,
            Category = FindingCategory.IdlePublicIp,
            Reason = "Public IP heç bir resursa bağlı deyil.",
            Recommendation = "İstifadə olunmayan IP-ni azad edin.",
            MonthlyCost = r.MonthlyCost, EstimatedMonthlySavings = r.MonthlyCost
        };
    }
}

public class OversizedVmRule : IWasteRule
{
    private const double CpuThreshold = 20.0;
    private const decimal SavingsRatio = 0.5m;

    public Finding? Evaluate(CostRecord r)
    {
        var isVm = r.ResourceType.Contains("virtual machine", StringComparison.OrdinalIgnoreCase)
                || r.ResourceType.Contains("ec2", StringComparison.OrdinalIgnoreCase)
                || r.ResourceType.Equals("vm", StringComparison.OrdinalIgnoreCase);
        if (!isVm || r.AvgCpuPercent is null || r.AvgCpuPercent >= CpuThreshold) return null;

        return new Finding
        {
            ResourceId = r.ResourceId, ResourceName = r.ResourceName, ResourceType = r.ResourceType,
            Category = FindingCategory.OversizedVm,
            Reason = $"Orta CPU istifadəsi cəmi {r.AvgCpuPercent:0.#}% (ölçü: {r.SkuOrSize ?? "?"}).",
            Recommendation = "Bir kiçik ölçüyə (SKU) keçin.",
            MonthlyCost = r.MonthlyCost, EstimatedMonthlySavings = Math.Round(r.MonthlyCost * SavingsRatio, 2)
        };
    }
}
