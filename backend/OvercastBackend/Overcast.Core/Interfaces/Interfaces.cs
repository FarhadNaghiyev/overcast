using Overcast.Core.DTOs;
using Overcast.Core.Entities;

namespace Overcast.Core.Interfaces;

public interface IScanRepository
{
    Task<Scan?> GetAsync(Guid id, bool includeFindings, CancellationToken ct = default);
    Task<IReadOnlyList<Scan>> ListAsync(CancellationToken ct = default);
    Task AddAsync(Scan scan, CancellationToken ct = default);
    Task<bool> ExistsAsync(Guid id, CancellationToken ct = default);
}

public interface ICostCsvParser
{
    (string Provider, IReadOnlyList<CostRecord> Records) Parse(Stream csv);
}

public interface IWasteRule
{
    /// <summary>Qayda uyğun gəlmirsə null qaytarır.</summary>
    Finding? Evaluate(CostRecord record);
}

public interface IAiSummaryService
{
    Task<string?> SummarizeAsync(IReadOnlyList<Finding> findings, decimal totalSavings, CancellationToken ct = default);
}

public interface IScanService
{
    Task<ScanDetailDto> CreateScanAsync(string fileName, Stream csv, CancellationToken ct = default);
    Task<IReadOnlyList<ScanSummaryDto>> ListAsync(CancellationToken ct = default);
    Task<ScanDetailDto?> GetAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<FindingDto>?> GetFindingsCachedAsync(Guid id, CancellationToken ct = default);
    Task<ScanDetailDto?> GetOptimizedAsync(Guid id, CancellationToken ct = default);
}
