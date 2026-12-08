import { connection, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/business/auth-service";
import {
  CsvUploadError,
  decodeUploadedCsvBytes,
} from "@/lib/business/csv-upload";
import { createScan, listScansForUser } from "@/lib/business/scan-service";
import { jsonWithCors, optionsResponse } from "@/lib/http/cors";

export async function OPTIONS(request: NextRequest) {
  return optionsResponse(request);
}

export async function GET(request: NextRequest) {
  await connection();

  const auth = await getAuthContext();
  if (!auth) {
    return jsonWithCors(
      { error: "Daxil olmaq tələb olunur." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
      request
    );
  }

  const orgParam =
    request.nextUrl.searchParams.get("organizationId")?.trim() || undefined;
  if (
    orgParam &&
    !auth.organizations.some((org) => org.id === orgParam)
  ) {
    return jsonWithCors(
      { error: "Seçilmiş təşkilata giriş icazəniz yoxdur." },
      { status: 403 },
      request
    );
  }

  try {
    const scans = await listScansForUser(auth.user.id, {
      organizationId: orgParam,
    });
    return jsonWithCors(
      scans,
      { status: 200, headers: { "Cache-Control": "no-store" } },
      request
    );
  } catch (err) {
    console.error("GET /api/scans failed:", err);
    return jsonWithCors(
      {
        error:
          "Skan tarixçəsi hazırda əlçatan deyil. Zəhmət olmasa bir az sonra yenidən cəhd edin.",
      },
      { status: 503 },
      request
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();

  const auth = await getAuthContext();
  if (!auth) {
    return jsonWithCors(
      { error: "Skan başlatmaq üçün daxil olun." },
      { status: 401 },
      request
    );
  }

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

  const requestedOrgField = formData.get("organizationId");
  const requestedOrgId =
    typeof requestedOrgField === "string" && requestedOrgField.trim().length > 0
      ? requestedOrgField.trim()
      : auth.activeOrganizationId;

  const targetOrg =
    auth.organizations.find((org) => org.id === requestedOrgId) ??
    auth.organizations[0] ??
    null;

  if (!targetOrg) {
    return jsonWithCors(
      { error: "Skan yaratmaq üçün aktiv təşkilat tapılmadı." },
      { status: 400 },
      request
    );
  }

  if (
    requestedOrgId &&
    !auth.organizations.some((org) => org.id === requestedOrgId)
  ) {
    return jsonWithCors(
      { error: "Seçilmiş təşkilata giriş icazəniz yoxdur." },
      { status: 403 },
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
    const result = await createScan({
      userId: auth.user.id,
      organizationId: targetOrg.id,
      organizationName: targetOrg.name,
      fileName,
      csvText,
    });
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
          "Skan yaradılarkən xəta baş verdi. Zəhmət olmasa bir az sonra yenidən cəhd edin.",
      },
      { status: 503 },
      request
    );
  }
}
