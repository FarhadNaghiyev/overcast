namespace Overcast.Core.Entities;

public class Scan
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string FileName { get; set; } = string.Empty;
    public string Provider { get; set; } = "azure"; // azure | aws
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public decimal TotalMonthlyCost { get; set; }
    public decimal TotalMonthlySavings { get; set; }
    public string? AiSummary { get; set; }
    public List<Finding> Findings { get; set; } = new();
}
