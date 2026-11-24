import { connection, type NextRequest } from "next/server";
import { getFindingsCached } from "@/lib/business/scan-service";
import { DEMO_SCAN_ID } from "@/lib/dal/demo-seeder";
import { emptyWithCors, jsonWithCors, optionsResponse } from "@/lib/http/cors";

export async function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const { findings, cacheStatus } = await getFindingsCached(DEMO_SCAN_ID);
    if (!findings) {
      return emptyWithCors(404, request, { "X-Cache": cacheStatus });
    }
    return jsonWithCors(
      findings,
      { status: 200, headers: { "X-Cache": cacheStatus } },
      request
    );
  } catch (err) {
    console.error("GET /api/scans/demo/findings failed:", err);
    return jsonWithCors(
      { error: "Verilənlər bazası əlçatan deyil." },
      { status: 503 },
      request
    );
  }
}
