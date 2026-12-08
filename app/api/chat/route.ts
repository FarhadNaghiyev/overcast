import { connection, type NextRequest } from "next/server";
import {
  ChatValidationError,
  generateFinOpsChatReply,
  getChatRateLimiter,
  sanitizeChatMessages,
} from "@/lib/business/ai-chat-service";
import { getAuthContext } from "@/lib/business/auth-service";
import {
  getOptimizedScanForUser,
  listScansForUser,
} from "@/lib/business/scan-service";
import type { ScanDetailDto, ScanSummaryDto } from "@/lib/core/types";
import { isValidUuid, jsonWithCors, optionsResponse } from "@/lib/http/cors";

const MAX_BODY_BYTES = 64_000;

export async function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

export async function POST(request: NextRequest) {
  await connection();

  const auth = await getAuthContext();
  if (!auth) {
    return jsonWithCors(
      { error: "AI köməkçisindən istifadə etmək üçün daxil olun." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
      request
    );
  }

  const rateStatus = getChatRateLimiter().check(auth.user.id);
  if (!rateStatus.allowed) {
    return jsonWithCors(
      {
        error: `Çox sayda sorğu göndərildi. Zəhmət olmasa ${rateStatus.retryAfterSeconds} saniyə sonra yenidən cəhd edin.`,
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(rateStatus.retryAfterSeconds),
        },
      },
      request
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const parsedLength = Number(contentLengthHeader);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
      return jsonWithCors(
        { error: "Sorğu ölçüsü çox böyükdür." },
        { status: 413, headers: { "Cache-Control": "no-store" } },
        request
      );
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return jsonWithCors(
      { error: "Sorğu gövdəsi oxuna bilmədi." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
      request
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return jsonWithCors(
      { error: "Sorğu ölçüsü maksimum limiti aşır." },
      { status: 413, headers: { "Cache-Control": "no-store" } },
      request
    );
  }

  let body: {
    messages?: unknown;
    organizationId?: unknown;
    scanId?: unknown;
  };
  try {
    body = JSON.parse(rawText) as typeof body;
  } catch {
    return jsonWithCors(
      { error: "Yanlış JSON formatı." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
      request
    );
  }

  let messages;
  try {
    messages = sanitizeChatMessages(body?.messages);
  } catch (err) {
    if (err instanceof ChatValidationError) {
      return jsonWithCors(
        { error: err.message },
        { status: err.status, headers: { "Cache-Control": "no-store" } },
        request
      );
    }
    return jsonWithCors(
      { error: "Mesajlar yoxlanılarkən xəta baş verdi." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
      request
    );
  }

  const requestedOrgId =
    typeof body?.organizationId === "string" && body.organizationId.trim().length > 0
      ? body.organizationId.trim()
      : undefined;

  if (
    requestedOrgId &&
    !auth.organizations.some((org) => org.id === requestedOrgId)
  ) {
    return jsonWithCors(
      { error: "Seçilmiş təşkilata giriş icazəniz yoxdur." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
      request
    );
  }

  const requestedScanId =
    typeof body?.scanId === "string" && body.scanId.trim().length > 0
      ? body.scanId.trim()
      : undefined;

  if (requestedScanId && !isValidUuid(requestedScanId)) {
    return jsonWithCors(
      { error: "Skan identifikatoru yanlışdır." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
      request
    );
  }

  const scopedOrgId = requestedOrgId ?? auth.activeOrganizationId ?? undefined;
  const activeOrg =
    auth.organizations.find((org) => org.id === scopedOrgId) ??
    auth.organizations[0] ??
    null;

  let scans: ScanSummaryDto[] = [];
  let focusedScan: ScanDetailDto | null = null;

  try {
    scans = await listScansForUser(auth.user.id, {
      organizationId: scopedOrgId,
      limit: 15,
    });

    if (requestedScanId) {
      focusedScan = await getOptimizedScanForUser(requestedScanId, auth.user.id);
    } else if (scans.length > 0) {
      focusedScan = await getOptimizedScanForUser(scans[0].id, auth.user.id);
    }
  } catch (err) {
    console.warn(
      "Chat context DB lookup unavailable, proceeding with empty scan context:",
      err instanceof Error ? err.message : "unknown"
    );
  }

  const result = await generateFinOpsChatReply(messages, {
    userName: auth.user.name,
    activeOrganizationName: activeOrg?.name ?? null,
    scans,
    focusedScan,
  });

  return jsonWithCors(
    result,
    { status: 200, headers: { "Cache-Control": "no-store" } },
    request
  );
}
