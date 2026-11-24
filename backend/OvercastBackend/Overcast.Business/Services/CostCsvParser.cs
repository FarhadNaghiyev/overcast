using System.Globalization;
using CsvHelper;
using CsvHelper.Configuration;
using Overcast.Core.DTOs;
using Overcast.Core.Interfaces;

namespace Overcast.Business.Services;

/// <summary>Azure Cost Management və AWS CUR export-larını oxuyur (sütun adları fərqli ola bilər).</summary>
public class CostCsvParser : ICostCsvParser
{
    private static readonly string[] IdCols = { "ResourceId", "lineItem/ResourceId", "resource_id" };
    private static readonly string[] NameCols = { "ResourceName", "resource_name" };
    private static readonly string[] TypeCols = { "ResourceType", "MeterCategory", "lineItem/ProductCode", "ServiceName", "resource_type" };
    private static readonly string[] CostCols = { "CostInBillingCurrency", "Cost", "PreTaxCost", "lineItem/UnblendedCost", "cost" };
    private static readonly string[] SkuCols = { "MeterSubCategory", "InstanceType", "product/instanceType", "Sku", "size" };
    private static readonly string[] AttachCols = { "ManagedBy", "AttachedTo", "AttachedResource", "attached_to" };
    private static readonly string[] CpuCols = { "AvgCpu", "AvgCpuPercent", "avg_cpu" };

    public (string Provider, IReadOnlyList<CostRecord> Records) Parse(Stream csv)
    {
        using var reader = new StreamReader(csv);
        using var parser = new CsvReader(reader, new CsvConfiguration(CultureInfo.InvariantCulture)
        {
            HeaderValidated = null, MissingFieldFound = null, BadDataFound = null
        });

        parser.Read();
        parser.ReadHeader();
        var headers = parser.HeaderRecord ?? Array.Empty<string>();
        var provider = headers.Any(h => h.StartsWith("lineItem/", StringComparison.OrdinalIgnoreCase)) ? "aws" : "azure";

        var map = new Dictionary<string, CostRecord>();
        while (parser.Read())
        {
            var id = Get(parser, headers, IdCols);
            if (string.IsNullOrWhiteSpace(id)) continue;

            var cost = decimal.TryParse(Get(parser, headers, CostCols), NumberStyles.Any, CultureInfo.InvariantCulture, out var c) ? c : 0m;
            double? cpu = double.TryParse(Get(parser, headers, CpuCols), NumberStyles.Any, CultureInfo.InvariantCulture, out var cp) ? cp : null;

            if (map.TryGetValue(id, out var existing))
            {
                existing.MonthlyCost += cost;
                continue;
            }

            var name = Get(parser, headers, NameCols);
            map[id] = new CostRecord
            {
                ResourceId = id,
                ResourceName = string.IsNullOrWhiteSpace(name) ? id.Split('/').Last() : name,
                ResourceType = Get(parser, headers, TypeCols) ?? "",
                SkuOrSize = Get(parser, headers, SkuCols),
                AttachedTo = Get(parser, headers, AttachCols),
                MonthlyCost = cost,
                AvgCpuPercent = cpu
            };
        }
        return (provider, map.Values.ToList());
    }

    private static string? Get(CsvReader r, string[] headers, string[] candidates)
    {
        foreach (var cand in candidates)
        {
            var h = headers.FirstOrDefault(x => x.Trim().Equals(cand, StringComparison.OrdinalIgnoreCase));
            if (h != null)
            {
                var v = r.GetField(h);
                if (!string.IsNullOrWhiteSpace(v)) return v.Trim();
            }
        }
        return null;
    }
}
