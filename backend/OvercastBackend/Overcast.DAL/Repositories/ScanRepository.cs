using Microsoft.EntityFrameworkCore;
using Overcast.Core.Interfaces;
using Overcast.Core.Entities;
using Overcast.DAL.Context;

namespace Overcast.DAL.Repositories;

public class ScanRepository : IScanRepository
{
    private readonly AppDbContext _db;
    public ScanRepository(AppDbContext db) => _db = db;

    public Task<Scan?> GetAsync(Guid id, bool includeFindings, CancellationToken ct = default)
    {
        IQueryable<Scan> q = _db.Scans.AsNoTracking();
        if (includeFindings) q = q.Include(s => s.Findings);
        return q.FirstOrDefaultAsync(s => s.Id == id, ct);
    }

    public async Task<IReadOnlyList<Scan>> ListAsync(CancellationToken ct = default)
        => await _db.Scans.AsNoTracking().Include(s => s.Findings)
                          .OrderByDescending(s => s.CreatedAt).Take(100).ToListAsync(ct);

    public async Task AddAsync(Scan scan, CancellationToken ct = default)
    {
        _db.Scans.Add(scan);
        await _db.SaveChangesAsync(ct);
    }

    public Task<bool> ExistsAsync(Guid id, CancellationToken ct = default)
        => _db.Scans.AnyAsync(s => s.Id == id, ct);
}
