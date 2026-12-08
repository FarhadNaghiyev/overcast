import { connection, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/business/auth-service";
import { getOptimizedScanForUser } from "@/lib/business/scan-service";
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
  ctx: RouteContext<"/api/scans/[id]/optimized">
) {
  await connection();

  const auth = await getAuthContext();
  if (!auth) {
    return jsonWithCors(
      { error: "Daxil olmaq tələb olunur." },
      { status: 401 },
      request
    );
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return emptyWithCors(404, request);
  }

  try {
    const result = await getOptimizedScanForUser(id, auth.user.id);
    if (!result) {
      return emptyWithCors(404, request);
    }
    return jsonWithCors(
      result,
      { status: 200, headers: { "X-Cache": "BYPASS", "Cache-Control": "no-store" } },
      request
    );
  } catch (err) {
    console.error(`GET /api/scans/${id}/optimized failed:`, err);
    return jsonWithCors(
      {
        error:
          "Hesabat hazırda əlçatan deyil. Zəhmət olmasa bir az sonra yenidən cəhd edin.",
      },
      { status: 503 },
      request
    );
  }
}
