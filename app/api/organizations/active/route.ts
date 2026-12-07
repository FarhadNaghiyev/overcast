import { connection, NextResponse, type NextRequest } from "next/server";
import { AuthError, getAuthContext } from "@/lib/business/auth-service";
import { setActiveOrganization } from "@/lib/business/organization-service";

export async function POST(request: NextRequest) {
  await connection();

  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json(
      { error: "Daxil olmaq tələb olunur." },
      { status: 401 }
    );
  }

  let body: { organizationId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Yanlış sorğu formatı." },
      { status: 400 }
    );
  }

  const orgId =
    typeof body.organizationId === "string" ? body.organizationId.trim() : "";
  if (!orgId) {
    return NextResponse.json(
      { error: "Təşkilat ID-si göstərilməyib." },
      { status: 400 }
    );
  }

  try {
    const active = await setActiveOrganization(
      auth.tokenHash,
      auth.organizations,
      orgId
    );
    return NextResponse.json(
      { activeOrganizationId: active.id, organization: active },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/organizations/active failed:", err);
    return NextResponse.json(
      { error: "Aktiv təşkilat dəyişdirilə bilmədi." },
      { status: 503 }
    );
  }
}
