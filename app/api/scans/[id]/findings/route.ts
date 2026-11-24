import { connection, type NextRequest } from "next/server";
import { getFindingsCached } from "@/lib/business/scan-service";
import {
  emptyWithCors,
  isValidUuid,
  jsonWithCors,
  optionsResponse,
} from "@/lib/http/cors";

export async function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/scans/[id]/findings">
) {
  await connection();
  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return emptyWithCors(404, request);
  }

  try {
    const { findings, cacheStatus } = await getFindingsCached(id);
    if (!findings) {
      return emptyWithCors(404, request, { "X-Cache": cacheStatus });
    }
    return jsonWithCors(
      findings,
      { status: 200, headers: { "X-Cache": cacheStatus } },
      request
    );
  } catch (err) {
    console.error(`GET /api/scans/${id}/findings failed:`, err);
    return jsonWithCors(
      { error: "Verilənlər bazası əlçatan deyil." },
      { status: 503 },
      request
    );
  }
}
