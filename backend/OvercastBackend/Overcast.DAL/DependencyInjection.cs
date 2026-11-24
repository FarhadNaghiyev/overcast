using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Overcast.Core.Interfaces;
using Overcast.DAL.Context;
using Overcast.DAL.Repositories;

namespace Overcast.DAL;

public static class DependencyInjection
{
    public static IServiceCollection AddDal(this IServiceCollection services, IConfiguration cfg)
    {
        var conn = cfg.GetConnectionString("Default")
                   ?? BuildFromSpringStyleEnv(cfg)
                   ?? throw new InvalidOperationException("ConnectionStrings:Default tapılmadı.");
        var provider = (cfg["Database:Provider"] ?? "postgres").ToLowerInvariant();

        services.AddDbContext<AppDbContext>(o =>
        {
            if (provider == "sqlserver") o.UseSqlServer(conn);
            else o.UseNpgsql(conn);
        });
        services.AddScoped<IScanRepository, ScanRepository>();
        return services;
    }

    // Köhnə Java mühit dəyişənləri (SPRING_DATASOURCE_*) ilə uyğunluq
    private static string? BuildFromSpringStyleEnv(IConfiguration cfg)
    {
        var url = cfg["SPRING_DATASOURCE_URL"];
        if (string.IsNullOrWhiteSpace(url)) return null;
        var user = cfg["SPRING_DATASOURCE_USERNAME"];
        var pass = cfg["SPRING_DATASOURCE_PASSWORD"];

        if (url.StartsWith("jdbc:postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            var u = new Uri(url.Replace("jdbc:", ""));
            return $"Host={u.Host};Port={(u.Port > 0 ? u.Port : 5432)};Database={u.AbsolutePath.Trim('/')};Username={user};Password={pass}";
        }
        if (url.StartsWith("jdbc:sqlserver://", StringComparison.OrdinalIgnoreCase))
        {
            var rest = url["jdbc:sqlserver://".Length..];
            var parts = rest.Split(';', StringSplitOptions.RemoveEmptyEntries);
            var db = parts.Skip(1).Select(p => p.Split('=')).FirstOrDefault(p => p[0].Equals("databaseName", StringComparison.OrdinalIgnoreCase))?[1];
            return $"Server={parts[0]};Database={db};User Id={user};Password={pass};Encrypt=True;TrustServerCertificate=False";
        }
        return null;
    }
}
