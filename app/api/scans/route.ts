import { connection, type NextRequest } from "next/server";
import {
  CsvUploadError,
  decodeUploadedCsvBytes,
} from "@/lib/business/csv-upload";
import { createScan, listScans } from "@/lib/business/scan-service";
import { jsonWithCors, optionsResponse } from "@/lib/http/cors";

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

  const originalFileNameField = formData.get("originalFileName");
  const fileName =
    typeof originalFileNameField === "string" &&
    originalFileNameField.trim().length > 0
      ? originalFileNameField.trim()
      : file.name;

  if (!fileName.toLowerCase().endsWith(".csv")) {
    return jsonWithCors(
      { error: "Yalnız .csv faylı qəbul olunur." },
      { status: 400 },
      request
    );
  }

  const encodingField = formData.get("encoding");
  const encoding =
    typeof encodingField === "string" ? encodingField.trim().toLowerCase() : null;

  let csvText: string;
  try {
    const rawBytes = Buffer.from(await file.arrayBuffer());
    csvText = decodeUploadedCsvBytes(rawBytes, encoding);
  } catch (err) {
    if (err instanceof CsvUploadError) {
      return jsonWithCors(
        { error: err.message },
        { status: err.status },
        request
      );
    }
    return jsonWithCors(
      { error: "CSV faylı oxunarkən xəta baş verdi." },
      { status: 400 },
      request
    );
  }

  try {
    const result = await createScan(fileName, csvText);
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
