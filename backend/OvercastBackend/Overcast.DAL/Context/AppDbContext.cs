using Microsoft.EntityFrameworkCore;
using Overcast.Core.Entities;

namespace Overcast.DAL.Context;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Scan> Scans => Set<Scan>();
    public DbSet<Finding> Findings => Set<Finding>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Scan>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.FileName).HasMaxLength(260);
            e.Property(x => x.Provider).HasMaxLength(16);
            e.Property(x => x.TotalMonthlyCost).HasPrecision(18, 2);
            e.Property(x => x.TotalMonthlySavings).HasPrecision(18, 2);
            e.HasMany(x => x.Findings).WithOne(x => x.Scan).HasForeignKey(x => x.ScanId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<Finding>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.ResourceId).HasMaxLength(512);
            e.Property(x => x.ResourceName).HasMaxLength(256);
            e.Property(x => x.ResourceType).HasMaxLength(128);
            e.Property(x => x.Category).HasConversion<string>().HasMaxLength(32);
            e.Property(x => x.MonthlyCost).HasPrecision(18, 2);
            e.Property(x => x.EstimatedMonthlySavings).HasPrecision(18, 2);
        });
    }
}
