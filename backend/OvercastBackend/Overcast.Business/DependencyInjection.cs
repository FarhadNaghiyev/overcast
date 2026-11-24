using Microsoft.Extensions.DependencyInjection;
using Overcast.Business.Rules;
using Overcast.Business.Services;
using Overcast.Core.Interfaces;

namespace Overcast.Business;

public static class DependencyInjection
{
    public static IServiceCollection AddBusiness(this IServiceCollection services)
    {
        services.AddMemoryCache();
        services.AddSingleton<ICostCsvParser, CostCsvParser>();
        services.AddSingleton<IWasteRule, UnattachedDiskRule>();
        services.AddSingleton<IWasteRule, IdlePublicIpRule>();
        services.AddSingleton<IWasteRule, OversizedVmRule>();
        services.AddHttpClient<IAiSummaryService, AiSummaryService>(c => c.Timeout = TimeSpan.FromSeconds(15));
        services.AddScoped<IScanService, ScanService>();
        return services;
    }
}
