import { connection, type NextRequest } from "next/server";
import { getOptimizedScan } from "@/lib/business/scan-service";
import { DEMO_SCAN_ID } from "@/lib/dal/demo-seeder";
import { emptyWithCors, jsonWithCors, optionsResponse } from "@/lib/http/cors";

export async function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const result = await getOptimizedScan(DEMO_SCAN_ID);
    if (!result) {
      return emptyWithCors(404, request);
    }
    return jsonWithCors(
      result,
      { status: 200, headers: { "X-Cache": "BYPASS" } },
      request
    );
  } catch (err) {
    console.error("GET /api/scans/demo/optimized failed:", err);
    return jsonWithCors(
      { error: "Verilənlər bazası əlçatan deyil." },
      { status: 503 },
      request
    );
  }
}
