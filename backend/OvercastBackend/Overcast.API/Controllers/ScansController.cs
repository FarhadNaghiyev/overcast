using Microsoft.AspNetCore.Mvc;
using Overcast.Core.Interfaces;
using Overcast.DAL.Seed;

namespace Overcast.API.Controllers;

[ApiController]
[Route("api/scans")]
public class ScansController : ControllerBase
{
    private readonly IScanService _svc;
    public ScansController(IScanService svc) => _svc = svc;

    [HttpPost]
    [RequestSizeLimit(20_000_000)]
    public async Task<IActionResult> Upload(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { error = "CSV faylı boşdur." });
        if (!file.FileName.EndsWith(".csv", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { error = "Yalnız .csv faylı qəbul olunur." });

        await using var s = file.OpenReadStream();
        var result = await _svc.CreateScanAsync(file.FileName, s, ct);
        return CreatedAtAction(nameof(Get), new { id = result.Scan.Id }, result);
    }

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct) => Ok(await _svc.ListAsync(ct));

    [HttpGet("demo")]
    public Task<IActionResult> Demo(CancellationToken ct) => Get(DemoSeeder.DemoScanId, ct);

    [HttpGet("demo/findings")]
    public Task<IActionResult> DemoFindings(CancellationToken ct) => Findings(DemoSeeder.DemoScanId, ct);

    [HttpGet("demo/optimized")]
    public Task<IActionResult> DemoOptimized(CancellationToken ct) => Optimized(DemoSeeder.DemoScanId, ct);

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id, CancellationToken ct)
        => (await _svc.GetAsync(id, ct)) is { } r ? Ok(r) : NotFound();

    [HttpGet("{id:guid}/findings")]
    public async Task<IActionResult> Findings(Guid id, CancellationToken ct)
        => (await _svc.GetFindingsCachedAsync(id, ct)) is { } r ? Ok(r) : NotFound();

    [HttpGet("{id:guid}/optimized")]
    public async Task<IActionResult> Optimized(Guid id, CancellationToken ct)
        => (await _svc.GetOptimizedAsync(id, ct)) is { } r ? Ok(r) : NotFound();
}
