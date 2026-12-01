using Overcast.Core.Entities;

namespace Overcast.Core.DTOs;

public record FindingDto(
    Guid Id, string ResourceId, string ResourceName, string ResourceType,
    string Category, string Reason, string Recommendation,
    decimal MonthlyCost, decimal EstimatedMonthlySavings);

public record ScanSummaryDto(
    Guid Id, string FileName, string Provider, DateTime CreatedAt,
    decimal TotalMonthlyCost, decimal TotalMonthlySavings, int FindingCount, string? AiSummary);

public record ScanDetailDto(ScanSummaryDto Scan, IReadOnlyList<FindingDto> Findings);

/// <summary>Bir CSV sətrinin normallaşdırılmış forması (Azure və AWS üçün ortaq).</summary>
public class CostRecord
{
    public string ResourceId { get; set; } = "";
    public string ResourceName { get; set; } = "";
    public string ResourceType { get; set; } = "";
    public string? SkuOrSize { get; set; }
    public string? AttachedTo { get; set; }
    public decimal MonthlyCost { get; set; }
    public double? AvgCpuPercent { get; set; }
}

public static class Mapping
{
    public static FindingDto ToDto(this Finding f) => new(
        f.Id, f.ResourceId, f.ResourceName, f.ResourceType, f.Category.ToString(),
        f.Reason, f.Recommendation, f.MonthlyCost, f.EstimatedMonthlySavings);

    public static ScanSummaryDto ToSummary(this Scan s) => new(
        s.Id, s.FileName, s.Provider, s.CreatedAt, s.TotalMonthlyCost,
        s.TotalMonthlySavings, s.Findings.Count, s.AiSummary);
}
