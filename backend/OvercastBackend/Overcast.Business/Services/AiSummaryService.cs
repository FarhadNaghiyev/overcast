using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Overcast.Core.Interfaces;
using Overcast.Core.Entities;

namespace Overcast.Business.Services;

/// <summary>İxtiyari AI xülasəsi. "Ai:ApiKey" boşdursa söndürülür (null qaytarır).</summary>
public class AiSummaryService : IAiSummaryService
{
    private readonly HttpClient _http;
    private readonly IConfiguration _cfg;
    public AiSummaryService(HttpClient http, IConfiguration cfg) { _http = http; _cfg = cfg; }

    public async Task<string?> SummarizeAsync(IReadOnlyList<Finding> findings, decimal totalSavings, CancellationToken ct = default)
    {
        var key = _cfg["Ai:ApiKey"];
        if (string.IsNullOrWhiteSpace(key) || findings.Count == 0) return null;

        var lines = string.Join("\n", findings.Take(20).Select(f => $"- {f.Category}: {f.ResourceName}, saves ${f.EstimatedMonthlySavings}/mo"));
        var prompt = $"Summarize these cloud waste findings in 3 sentences for a FinOps manager. Total savings ${totalSavings}/mo.\n{lines}";

        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.anthropic.com/v1/messages");
        req.Headers.Add("x-api-key", key);
        req.Headers.Add("anthropic-version", "2023-06-01");
        req.Content = JsonContent.Create(new
        {
            model = _cfg["Ai:Model"] ?? "claude-haiku-5-5",
            max_tokens = 300,
            messages = new[] { new { role = "user", content = prompt } }
        });

        try
        {
            using var res = await _http.SendAsync(req, ct);
            if (!res.IsSuccessStatusCode) return null;
            using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
            return doc.RootElement.GetProperty("content")[0].GetProperty("text").GetString();
        }
        catch { return null; }
    }
}
