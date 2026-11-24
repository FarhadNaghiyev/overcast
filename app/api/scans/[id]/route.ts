import { connection, type NextRequest } from "next/server";
import { getScan } from "@/lib/business/scan-service";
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
  ctx: RouteContext<"/api/scans/[id]">
) {
  await connection();
  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return emptyWithCors(404, request);
  }

  try {
    const result = await getScan(id);
    if (!result) {
      return emptyWithCors(404, request);
    }
    return jsonWithCors(result, { status: 200 }, request);
  } catch (err) {
    console.error(`GET /api/scans/${id} failed:`, err);
    return jsonWithCors(
      { error: "Verilənlər bazası əlçatan deyil." },
      { status: 503 },
      request
    );
  }
}
