import {
  roundCurrency,
  type ChatContextSummaryDto,
  type ChatMessageDto,
  type ChatResponseDto,
  type FindingCategory,
  type FindingDto,
  type ScanDetailDto,
  type ScanSummaryDto,
} from "../core/types";
import { resolveAiProvider } from "./ai-summary-service";

export const MAX_CHAT_MESSAGES = 12;
export const MAX_MESSAGE_LENGTH = 2000;
export const CHAT_TIMEOUT_MS = 20_000;
export const CHAT_RATE_LIMIT_WINDOW_MS = 60_000;
export const CHAT_RATE_LIMIT_MAX_REQUESTS = 20;

const ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const GEMINI_ENDPOINT_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";
const MAX_RATE_LIMIT_KEYS = 2000;

const CATEGORY_LABELS_AZ: Record<FindingCategory, string> = {
  UnattachedDisk: "Qoşulmamış disk",
  IdlePublicIp: "Boş Public IP",
  OversizedVm: "Böyük VM",
};

export class ChatValidationError extends Error {
  public readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ChatValidationError";
    this.status = status;
  }
}

/**
 * Validates, cleans, and truncates chat message history before LLM/fallback processing.
 */
export function sanitizeChatMessages(raw: unknown): ChatMessageDto[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new ChatValidationError("Ən azı bir mesaj göndərilməlidir.", 400);
  }

  const sanitized: ChatMessageDto[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) {
      throw new ChatValidationError("Mesaj formatı yanlışdır.", 400);
    }

    const record = item as { role?: unknown; content?: unknown };
    if (record.role !== "user" && record.role !== "assistant") {
      throw new ChatValidationError("Mesaj rolu etibarsızdır.", 400);
    }
    if (typeof record.content !== "string") {
      throw new ChatValidationError("Mesaj mətni etibarsızdır.", 400);
    }

    const cleaned = record.content.replace(/\u0000/g, "").trim();
    if (!cleaned) {
      throw new ChatValidationError("Boş mesaj göndərilə bilməz.", 400);
    }
    if (cleaned.length > MAX_MESSAGE_LENGTH) {
      throw new ChatValidationError(
        `Mesaj maksimum ${MAX_MESSAGE_LENGTH} simvol ola bilər.`,
        400
      );
    }

    sanitized.push({
      role: record.role,
      content: cleaned,
    });
  }

  const trimmedHistory = sanitized.slice(-MAX_CHAT_MESSAGES);
  const last = trimmedHistory[trimmedHistory.length - 1];
  if (!last || last.role !== "user") {
    throw new ChatValidationError(
      "Sonuncu mesaj istifadəçi tərəfindən olmalıdır.",
      400
    );
  }

  return trimmedHistory;
}

/**
 * Per-key in-memory sliding-window rate limiter for chat endpoints.
 */
export class SlidingWindowRateLimiter {
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(
    windowMs = CHAT_RATE_LIMIT_WINDOW_MS,
    maxRequests = CHAT_RATE_LIMIT_MAX_REQUESTS
  ) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  public check(
    key: string,
    nowMs = Date.now()
  ): { allowed: boolean; retryAfterSeconds: number } {
    const cutoff = nowMs - this.windowMs;
    const existing = this.buckets.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= this.maxRequests) {
      const oldest = active[0] ?? nowMs;
      const retryMs = Math.max(1000, oldest + this.windowMs - nowMs);
      this.buckets.set(key, active);
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil(retryMs / 1000),
      };
    }

    active.push(nowMs);
    this.buckets.set(key, active);

    // Keep memory bounded if many distinct users hit the instance.
    if (this.buckets.size > MAX_RATE_LIMIT_KEYS) {
      for (const [bucketKey, timestamps] of this.buckets) {
        const fresh = timestamps.filter((ts) => ts > cutoff);
        if (fresh.length === 0) {
          this.buckets.delete(bucketKey);
        }
        if (this.buckets.size <= MAX_RATE_LIMIT_KEYS) {
          break;
        }
      }
    }

    return { allowed: true, retryAfterSeconds: 0 };
  }
}

declare global {
  var __overcastChatRateLimiter: SlidingWindowRateLimiter | undefined;
}

export function getChatRateLimiter(): SlidingWindowRateLimiter {
  if (!globalThis.__overcastChatRateLimiter) {
    globalThis.__overcastChatRateLimiter = new SlidingWindowRateLimiter(
      CHAT_RATE_LIMIT_WINDOW_MS,
      CHAT_RATE_LIMIT_MAX_REQUESTS
    );
  }
  return globalThis.__overcastChatRateLimiter;
}

export interface ChatContextSnapshot {
  userName: string;
  activeOrganizationName: string | null;
  scans: readonly ScanSummaryDto[];
  focusedScan: ScanDetailDto | null;
}

function buildContextSummary(
  context: ChatContextSnapshot
): ChatContextSummaryDto {
  const totalMonthlySavings = roundCurrency(
    context.scans.reduce((sum, s) => sum + s.totalMonthlySavings, 0)
  );
  return {
    scanCount: context.scans.length,
    totalMonthlySavings,
    focusedScanFileName: context.focusedScan?.scan.fileName ?? null,
  };
}

/**
 * Builds the grounded FinOps system prompt with allowlisted scan and finding context.
 */
export function buildFinOpsSystemPrompt(context: ChatContextSnapshot): string {
  const totalMonthlyCost = roundCurrency(
    context.scans.reduce((sum, s) => sum + s.totalMonthlyCost, 0)
  );
  const totalMonthlySavings = roundCurrency(
    context.scans.reduce((sum, s) => sum + s.totalMonthlySavings, 0)
  );
  const annualSavings = roundCurrency(totalMonthlySavings * 12);

  const scanLines =
    context.scans.length === 0
      ? "Aktiv skan yoxdur (istifadəçi hələ CSV yükləməyib)."
      : context.scans
          .slice(0, 8)
          .map(
            (s) =>
              `- ${s.fileName} (${s.provider.toUpperCase()}, təşkilat: ${s.organizationName}): ` +
              `xərc $${s.totalMonthlyCost.toFixed(2)}/ay, qənaət $${s.totalMonthlySavings.toFixed(2)}/ay, ` +
              `tapıntı sayı: ${s.findingCount}`
          )
          .join("\n");

  let focusedSection = "Fokuslanmış skan seçilməyib.";
  if (context.focusedScan) {
    const { scan, findings } = context.focusedScan;
    const topFindings = findings
      .slice(0, 15)
      .map(
        (f, index) =>
          `${index + 1}. [${CATEGORY_LABELS_AZ[f.category]}] ${f.resourceName} (${f.resourceType}) — ` +
          `xərc: $${f.monthlyCost.toFixed(2)}/ay, qənaət: $${f.estimatedMonthlySavings.toFixed(2)}/ay | ` +
          `Səbəb: ${f.reason} | Tövsiyə: ${f.recommendation}`
      )
      .join("\n");

    focusedSection = [
      `Fokuslanmış skan: ${scan.fileName} (${scan.provider.toUpperCase()})`,
      `Ümumi xərc: $${scan.totalMonthlyCost.toFixed(2)}/ay | Təxmini qənaət: $${scan.totalMonthlySavings.toFixed(2)}/ay | Tapıntılar: ${findings.length}`,
      topFindings ? `Ən yüksək qənaətli tapıntılar:\n${topFindings}` : "Bu skanda israf tapıntısı yoxdur.",
    ].join("\n");
  }

  return [
    "Sən Overcast AI adlı bulud FinOps köməkçisisən (Azure Cost Management və AWS CUR üzrə ixtisaslaşmısan).",
    "QAYDALAR:",
    "1. Cavabları əsasən Azərbaycan dilində ver (əgər istifadəçi başqa dildə yazarsa, həmin dildə cavab ver).",
    "2. Yalnız aşağıdakı təsdiqlənmiş kontekstdəki rəqəmlərə, resurs adlarına və qaydalara istinad et. Heç vaxt uydurma resurs və ya qiymət yazma.",
    "3. Qısa, praktik, strukturlaşdırılmış və təhlükəsizlik yönümlü (silməzdən əvvəl snapshot/etiket/owner yoxlaması) tövsiyələr ver.",
    "4. Overcast-ın 3 FinOps qaydası: UnattachedDisk (VM-ə qoşulmamış disk/volume: 100% qənaət), IdlePublicIp (boş Public/Elastic IP: 100% qənaət), OversizedVm (AvgCpuPercent < 20% olan VM/EC2: ~50% qənaət).",
    "5. Skan məlumatları məxfilik üçün 24 saatdan sonra avtomatik silinir.",
    "",
    `İstifadəçi: ${context.userName}`,
    `Aktiv təşkilat: ${context.activeOrganizationName ?? "Seçilməyib"}`,
    `Son 24 saatdakı aktiv skan sayı: ${context.scans.length}`,
    `Ümumi aylıq xərc (bütün aktiv skanlar): $${totalMonthlyCost.toFixed(2)}`,
    `Ümumi aylıq qənaət potensialı: $${totalMonthlySavings.toFixed(2)} (illik: $${annualSavings.toFixed(2)})`,
    "",
    "Son skanlar:",
    scanLines,
    "",
    focusedSection,
  ].join("\n");
}

function formatFindingBullet(f: FindingDto): string {
  return `- **${f.resourceName}** (${CATEGORY_LABELS_AZ[f.category]}, ${f.resourceType}): **$${f.estimatedMonthlySavings.toFixed(2)}/ay** qənaət — ${f.recommendation}`;
}

function includesAny(text: string, terms: readonly string[]): boolean {
  return terms.some((term) => text.includes(term));
}

/**
 * Deterministic FinOps analytical fallback when no AI_API_KEY is configured
 * or when the upstream LLM request fails.
 */
export function buildFallbackChatReply(
  messages: readonly ChatMessageDto[],
  context: ChatContextSnapshot
): string {
  const lastUserMsg =
    [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const query = lastUserMsg.toLowerCase();

  const totalMonthlySavings = roundCurrency(
    context.scans.reduce((sum, s) => sum + s.totalMonthlySavings, 0)
  );
  const annualSavings = roundCurrency(totalMonthlySavings * 12);
  const focusedFindings = context.focusedScan?.findings ?? [];

  if (context.scans.length === 0) {
    return [
      `Salam, **${context.userName}**! Hazırda son 24 saatda aktiv skanınız yoxdur.`,
      "",
      "Başlamaq üçün idarə panelindən **Azure Cost Management** və ya **AWS CUR** `.csv` faylını yükləyə, yaxud hazır nümunə CSV-lərdən birini sınaqdan keçirə bilərsiniz.",
      "",
      "Overcast avtomatik olaraq 3 FinOps qaydasını yoxlayır:",
      "- **Qoşulmamış disk**: VM-ə bağlı olmayan disk/volume xərclərində **100%** qənaət",
      "- **Boş Public IP**: İstifadəsiz Public/Elastic IP-lərdə **100%** qənaət",
      "- **Böyük VM (CPU < 20%)**: Aşağı yüklü VM/EC2 ölçüsünü kiçildərək **~50%** qənaət",
    ].join("\n");
  }

  if (
    includesAny(query, [
      "təhlükəsiz",
      "sil",
      "safe",
      "delete",
      "risk",
      "snapshot",
    ])
  ) {
    return [
      "Resursları silməzdən və ya ölçüsünü azaltmazdan əvvəl bu **3 addımlı FinOps təhlükəsizlik yoxlamasını** tətbiq edin:",
      "",
      "1. **Snapshot / Backup alın**: Qoşulmamış diskləri (`UnattachedDisk`) silməzdən əvvəl snapshot yaradın və 7–14 gün saxlayın.",
      "2. **Sahiblik və mühit etiketlərini yoxlayın**: `env`, `owner` və `terraform`/`bicep` IaC idarəetməsini yoxlayın ki, avtomatlaşdırma resursu yenidən yaratmasın.",
      "3. **Yük piklərini nəzərdən keçirin**: `OversizedVm` resurslarını kiçiltməzdən əvvəl yalnız orta deyil, son 14–30 günün pik CPU və RAM göstəricilərini yoxlayın.",
    ].join("\n");
  }

  if (
    includesAny(query, ["vm", "ec2", "cpu", "böyük", "oversized", "ölçü"])
  ) {
    const vms = focusedFindings.filter((f) => f.category === "OversizedVm");
    if (vms.length === 0) {
      return context.focusedScan
        ? `**${context.focusedScan.scan.fileName}** skanında CPU istifadəsi 20%-dən aşağı olan böyük VM tapılmadı.`
        : "Böyük VM tapıntılarını görmək üçün son skanlardan birini açın və ya detay səhifəsindən soruşun.";
    }
    const vmSavings = roundCurrency(
      vms.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)
    );
    return [
      `**${context.focusedScan?.scan.fileName}** üzrə **${vms.length} böyük VM** tapıldı (ümumi **$${vmSavings.toFixed(2)}/ay** qənaət potensialı):`,
      "",
      ...vms.slice(0, 5).map(formatFindingBullet),
      "",
      "Ölçünü bir pillə aşağı salmazdan əvvəl pik CPU/RAM qrafiklərini və disk IOPS limitlərini yoxlayın.",
    ].join("\n");
  }

  if (
    includesAny(query, ["disk", "ebs", "volume", "qoşulmamış", "unattached"])
  ) {
    const disks = focusedFindings.filter(
      (f) => f.category === "UnattachedDisk"
    );
    if (disks.length === 0) {
      return context.focusedScan
        ? `**${context.focusedScan.scan.fileName}** skanında qoşulmamış disk və ya EBS volume tapılmadı.`
        : "Qoşulmamış diskləri görmək üçün aktiv skanlardan birini seçin.";
    }
    const diskSavings = roundCurrency(
      disks.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)
    );
    return [
      `**${context.focusedScan?.scan.fileName}** üzrə **${disks.length} qoşulmamış disk** aşkarlandı (**$${diskSavings.toFixed(2)}/ay** qənaət):`,
      "",
      ...disks.slice(0, 5).map(formatFindingBullet),
      "",
      "Tövsiyə: Təcili silməzdən əvvəl arxivi/snapshot-ı götürüb saxlama müddətindən sonra diskləri ləğv edin.",
    ].join("\n");
  }

  if (includesAny(query, ["ip", "elastic", "public", "boş", "idle"])) {
    const ips = focusedFindings.filter((f) => f.category === "IdlePublicIp");
    if (ips.length === 0) {
      return context.focusedScan
        ? `**${context.focusedScan.scan.fileName}** skanında boş Public və ya Elastic IP tapılmadı.`
        : "Boş Public IP tapıntılarını görmək üçün skan detayına baxın.";
    }
    const ipSavings = roundCurrency(
      ips.reduce((sum, f) => sum + f.estimatedMonthlySavings, 0)
    );
    return [
      `**${context.focusedScan?.scan.fileName}** üzrə **${ips.length} boş IP** tapıldı (**$${ipSavings.toFixed(2)}/ay** qənaət):`,
      "",
      ...ips.slice(0, 5).map(formatFindingBullet),
      "",
      "DNS qeydlərində və ya firewall allowlist-lərində istifadə olunmadığını təsdiqlədikdən sonra bu IP-ləri sərbəst buraxın.",
    ].join("\n");
  }

  if (
    includesAny(query, [
      "ən böyük",
      "top",
      "qənaət",
      "savings",
      "biggest",
      "highest",
      "prioritet",
    ])
  ) {
    if (focusedFindings.length > 0 && context.focusedScan) {
      return [
        `**${context.focusedScan.scan.fileName}** skanında ən yüksək qənaət gətirən resurslar (cəmi **$${context.focusedScan.scan.totalMonthlySavings.toFixed(2)}/ay**):`,
        "",
        ...focusedFindings.slice(0, 5).map(formatFindingBullet),
      ].join("\n");
    }

    const topScans = [...context.scans]
      .sort((a, b) => b.totalMonthlySavings - a.totalMonthlySavings)
      .slice(0, 5);
    return [
      `Son 24 saatda ümumi **$${totalMonthlySavings.toFixed(2)}/ay** qənaət potensialı var. Ən yüksək qənaətli skanlar:`,
      "",
      ...topScans.map(
        (s) =>
          `- **${s.fileName}** (${s.provider.toUpperCase()}): **$${s.totalMonthlySavings.toFixed(2)}/ay** (${s.findingCount} tapıntı)`
      ),
    ].join("\n");
  }

  const headerLine = `Son 24 saatda **${context.scans.length} aktiv skan** üzrə ümumi **$${totalMonthlySavings.toFixed(2)}/ay** (illik **$${annualSavings.toFixed(2)}**) qənaət potensialınız var.`;
  const focusBlock =
    context.focusedScan && focusedFindings.length > 0
      ? [
          "",
          `Son skan (**${context.focusedScan.scan.fileName}**) üzrə əsas tövsiyələr:`,
          ...focusedFindings.slice(0, 3).map(formatFindingBullet),
        ]
      : [];

  return [
    headerLine,
    ...focusBlock,
    "",
    "Məndən soruşa bilərsiniz: *\"Ən böyük qənaət haradadır?\"*, *\"Böyük VM-ləri göstər\"*, və ya *\"Silməzdən əvvəl nəyi yoxlayım?\"*",
  ].join("\n");
}

/**
 * Generates an AI FinOps chat reply grounded in user's scan context,
 * gracefully falling back to deterministic FinOps analysis when AI_API_KEY
 * is absent or the upstream provider fails.
 */
export async function generateFinOpsChatReply(
  messages: readonly ChatMessageDto[],
  context: ChatContextSnapshot
): Promise<ChatResponseDto> {
  const contextSummary = buildContextSummary(context);
  const apiKey = process.env.AI_API_KEY?.trim();

  if (!apiKey) {
    return {
      reply: buildFallbackChatReply(messages, context),
      mode: "fallback",
      contextSummary,
    };
  }

  const { provider, model } = resolveAiProvider(apiKey, process.env.AI_MODEL);
  const systemPrompt = buildFinOpsSystemPrompt(context);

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
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            contents: messages.map((m) => ({
              role: m.role === "assistant" ? "model" : "user",
              parts: [{ text: m.content }],
            })),
            generationConfig: {
              maxOutputTokens: 1024,
              temperature: 0.4,
            },
          }),
          signal: AbortSignal.timeout(CHAT_TIMEOUT_MS),
        }
      );

      if (!response.ok) {
        console.warn(`Gemini chat request failed with status ${response.status}`);
        return {
          reply: buildFallbackChatReply(messages, context),
          mode: "fallback",
          contextSummary,
        };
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

      if (!text) {
        return {
          reply: buildFallbackChatReply(messages, context),
          mode: "fallback",
          contextSummary,
        };
      }

      return {
        reply: text,
        mode: "ai",
        provider,
        model,
        contextSummary,
      };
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
        max_tokens: 800,
        temperature: 0.4,
        system: systemPrompt,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
      }),
      signal: AbortSignal.timeout(CHAT_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(`Anthropic chat request failed with status ${response.status}`);
      return {
        reply: buildFallbackChatReply(messages, context),
        mode: "fallback",
        contextSummary,
      };
    }

    const payload = (await response.json()) as {
      content?: Array<{ text?: string }>;
    };
    const text = payload.content?.[0]?.text?.trim();
    if (!text) {
      return {
        reply: buildFallbackChatReply(messages, context),
        mode: "fallback",
        contextSummary,
      };
    }

    return {
      reply: text,
      mode: "ai",
      provider,
      model,
      contextSummary,
    };
  } catch (err) {
    console.warn(
      "AI chat generation error:",
      err instanceof Error ? err.message : "unknown"
    );
    return {
      reply: buildFallbackChatReply(messages, context),
      mode: "fallback",
      contextSummary,
    };
  }
}
