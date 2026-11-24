using Microsoft.Extensions.Caching.Memory;
using Overcast.Core.DTOs;
using Overcast.Core.Interfaces;
using Overcast.Core.Entities;

namespace Overcast.Business.Services;

public class ScanService : IScanService
{
    private readonly IScanRepository _repo;
    private readonly ICostCsvParser _parser;
    private readonly IEnumerable<IWasteRule> _rules;
    private readonly IAiSummaryService _ai;
    private readonly IMemoryCache _cache;

    public ScanService(IScanRepository repo, ICostCsvParser parser, IEnumerable<IWasteRule> rules,
                       IAiSummaryService ai, IMemoryCache cache)
    {
        _repo = repo; _parser = parser; _rules = rules; _ai = ai; _cache = cache;
    }

    public async Task<ScanDetailDto> CreateScanAsync(string fileName, Stream csv, CancellationToken ct = default)
    {
        var (provider, records) = _parser.Parse(csv);

        var findings = records
            .Select(r => _rules.Select(rule => rule.Evaluate(r)).FirstOrDefault(f => f != null))
            .Where(f => f != null).Select(f => f!)
            .OrderByDescending(f => f.EstimatedMonthlySavings)
            .ToList();

        var scan = new Scan
        {
            FileName = fileName,
            Provider = provider,
            TotalMonthlyCost = records.Sum(r => r.MonthlyCost),
            TotalMonthlySavings = findings.Sum(f => f.EstimatedMonthlySavings),
            Findings = findings
        };
        scan.AiSummary = await _ai.SummarizeAsync(findings, scan.TotalMonthlySavings, ct);

        await _repo.AddAsync(scan, ct);
        return new ScanDetailDto(scan.ToSummary(), scan.Findings.Select(f => f.ToDto()).ToList());
    }

    public async Task<IReadOnlyList<ScanSummaryDto>> ListAsync(CancellationToken ct = default)
        => (await _repo.ListAsync(ct)).Select(s => s.ToSummary()).ToList();

    public async Task<ScanDetailDto?> GetAsync(Guid id, CancellationToken ct = default)
    {
        var s = await _repo.GetAsync(id, true, ct);
        return s is null ? null : new ScanDetailDto(s.ToSummary(), s.Findings.Select(f => f.ToDto()).ToList());
    }

    public async Task<IReadOnlyList<FindingDto>?> GetFindingsCachedAsync(Guid id, CancellationToken ct = default)
    {
        return await _cache.GetOrCreateAsync($"findings:{id}", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(60);
            var s = await _repo.GetAsync(id, true, ct);
            return s?.Findings.Select(f => f.ToDto()).ToList() as IReadOnlyList<FindingDto>;
        });
    }

    public async Task<ScanDetailDto?> GetOptimizedAsync(Guid id, CancellationToken ct = default)
    {
        var s = await _repo.GetAsync(id, true, ct); // qəsdən keşsiz
        if (s is null) return null;
        var top = s.Findings.OrderByDescending(f => f.EstimatedMonthlySavings).Select(f => f.ToDto()).ToList();
        return new ScanDetailDto(s.ToSummary(), top);
    }
}
