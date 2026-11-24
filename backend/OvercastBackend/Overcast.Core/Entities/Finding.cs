namespace Overcast.Core.Entities;

public enum FindingCategory
{
    UnattachedDisk,
    IdlePublicIp,
    OversizedVm
}

public class Finding
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ScanId { get; set; }
    public Scan? Scan { get; set; }
    public string ResourceId { get; set; } = string.Empty;
    public string ResourceName { get; set; } = string.Empty;
    public string ResourceType { get; set; } = string.Empty;
    public FindingCategory Category { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string Recommendation { get; set; } = string.Empty;
    public decimal MonthlyCost { get; set; }
    public decimal EstimatedMonthlySavings { get; set; }
}
