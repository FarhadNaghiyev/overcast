import { connection, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/business/auth-service";
import { deleteScanForUser, getScanForUser } from "@/lib/business/scan-service";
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
    const result = await getScanForUser(id, auth.user.id);
    if (!result) {
      return emptyWithCors(404, request);
    }
    return jsonWithCors(
      result,
      { status: 200, headers: { "Cache-Control": "no-store" } },
      request
    );
  } catch (err) {
    console.error(`GET /api/scans/${id} failed:`, err);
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

export async function DELETE(
  request: NextRequest,
  ctx: RouteContext<"/api/scans/[id]">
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
    const deleted = await deleteScanForUser(id, auth.user.id);
    if (!deleted) {
      return emptyWithCors(404, request);
    }
    return jsonWithCors({ ok: true }, { status: 200 }, request);
  } catch (err) {
    console.error(`DELETE /api/scans/${id} failed:`, err);
    return jsonWithCors(
      { error: "Skan silinərkən xəta baş verdi." },
      { status: 503 },
      request
    );
  }
}
