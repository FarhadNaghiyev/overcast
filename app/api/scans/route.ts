import { connection, type NextRequest } from "next/server";
import { createScan, listScans } from "@/lib/business/scan-service";
import { jsonWithCors, optionsResponse } from "@/lib/http/cors";

const MAX_CSV_BYTES = 20_000_000;

export async function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const scans = await listScans();
    return jsonWithCors(scans, { status: 200 }, request);
  } catch (err) {
    console.error("GET /api/scans failed:", err);
    return jsonWithCors(
      {
        error:
          "Verilənlər bazasına qoşulmaq mümkün olmadı. MongoDB xidmətinin aktiv olduğunu yoxlayın.",
      },
      { status: 503 },
      request
    );
  }
}

export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonWithCors(
      { error: "CSV faylı boşdur." },
      { status: 400 },
      request
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return jsonWithCors(
      { error: "CSV faylı boşdur." },
      { status: 400 },
      request
    );
  }

  if (!file.name.toLowerCase().endsWith(".csv")) {
    return jsonWithCors(
      { error: "Yalnız .csv faylı qəbul olunur." },
      { status: 400 },
      request
    );
  }

  if (file.size > MAX_CSV_BYTES) {
    return jsonWithCors(
      { error: "CSV faylı maksimum 20 MB ola bilər." },
      { status: 413 },
      request
    );
  }

  try {
    const csvText = await file.text();
    const result = await createScan(file.name, csvText);
    const location = new URL(
      `/api/scans/${result.scan.id}`,
      request.url
    ).toString();

    return jsonWithCors(
      result,
      {
        status: 201,
        headers: { Location: location },
      },
      request
    );
  } catch (err) {
    console.error("POST /api/scans failed:", err);
    return jsonWithCors(
      {
        error:
          "Skan yaradılarkən xəta baş verdi. MongoDB bağlantısını yoxlayın.",
      },
      { status: 503 },
      request
    );
  }
}
