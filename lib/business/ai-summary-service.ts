import type { FindingDto } from "../core/types";

const ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const GEMINI_ENDPOINT_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_ANTHROPIC_MODEL = "claude-haiku-4-5";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEPRECATED_GEMINI_MODELS = new Set(["gemini-2.5-flash"]);
const REQUEST_TIMEOUT_MS = 15_000;

export function resolveAiProvider(
  apiKey: string,
  configuredModel?: string
): { provider: "gemini" | "anthropic"; model: string } {
  const trimmedModel = configuredModel?.trim() || "";
  const isGoogleKey = apiKey.startsWith("AIza") || apiKey.startsWith("AQ.");
  const isGemini =
    isGoogleKey || trimmedModel.toLowerCase().startsWith("gemini");

  if (isGemini) {
    let model =
      trimmedModel && trimmedModel.toLowerCase().startsWith("gemini")
        ? trimmedModel
        : DEFAULT_GEMINI_MODEL;

    if (DEPRECATED_GEMINI_MODELS.has(model.toLowerCase())) {
      model = DEFAULT_GEMINI_MODEL;
    }

    return { provider: "gemini", model };
  }

  return {
    provider: "anthropic",
    model: trimmedModel || DEFAULT_ANTHROPIC_MODEL,
  };
}

/**
 * Optional AI executive summary via Google Gemini (AI Studio) or Anthropic Claude.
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

  const { provider, model } = resolveAiProvider(apiKey, process.env.AI_MODEL);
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
    if (provider === "gemini") {
      const response = await fetch(
        `${GEMINI_ENDPOINT_BASE}/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: 1024 },
          }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        }
      );

      if (!response.ok) {
        console.warn(`Gemini summary request failed with status ${response.status}`);
        return null;
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ text?: string; thought?: boolean }>;
          };
        }>;
      };
      const text = payload.candidates?.[0]?.content?.parts
        ?.filter((p) => !p.thought)
        .map((p) => p.text ?? "")
        .join("")
        .trim();
      return text || null;
    }

    const response = await fetch(ANTHROPIC_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model,
        max_tokens: 400,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(
        `Anthropic summary request failed with status ${response.status}`
      );
      return null;
    }

    const payload = (await response.json()) as {
      content?: Array<{ text?: string }>;
    };
    const text = payload.content?.[0]?.text?.trim();
    return text || null;
  } catch (err) {
    console.warn("AI summary generation error:", err instanceof Error ? err.message : "unknown");
    return null;
  }
}
