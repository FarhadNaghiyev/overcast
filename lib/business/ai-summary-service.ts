import type { FindingDto } from "../core/types";

const ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const REQUEST_TIMEOUT_MS = 15_000;

/**
 * Optional AI executive summary via Anthropic Messages API.
 * Disabled gracefully (returns null) when AI_API_KEY is empty or findings are empty.
 */
export async function summarizeFindings(
  findings: readonly FindingDto[],
  totalSavings: number
): Promise<string | null> {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey || findings.length === 0) {
    return null;
  }

  const model = process.env.AI_MODEL?.trim() || "claude-haiku-4-5";
  const lines = findings
    .slice(0, 20)
    .map(
      (f) =>
        `- ${f.category}: ${f.resourceName}, qənaət $${f.estimatedMonthlySavings.toFixed(2)}/ay`
    )
    .join("\n");

  const prompt =
    `Bu bulud xərcləri israfı tapıntılarını FinOps meneceri üçün Azərbaycan dilində 3 qısa cümlə ilə xülasə et. ` +
    `Ümumi aylıq qənaət $${totalSavings.toFixed(2)}/ay.\n${lines}`;

  try {
    const response = await fetch(ANTHROPIC_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model,
        max_tokens: 300,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as {
      content?: Array<{ text?: string }>;
    };
    const text = payload.content?.[0]?.text?.trim();
    return text || null;
  } catch {
    return null;
  }
}
