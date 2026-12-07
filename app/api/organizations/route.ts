import { connection, NextResponse, type NextRequest } from "next/server";
import { AuthError, getAuthContext } from "@/lib/business/auth-service";
import { createOrganizationForUser } from "@/lib/business/organization-service";

export async function GET() {
  await connection();

  try {
    const auth = await getAuthContext();
    if (!auth) {
      return NextResponse.json(
        { error: "Daxil olmaq tələb olunur." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        organizations: auth.organizations,
        activeOrganizationId: auth.activeOrganizationId,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/organizations failed:", err);
    return NextResponse.json(
      { error: "Təşkilatları yükləmək mümkün olmadı." },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();

  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json(
      { error: "Daxil olmaq tələb olunur." },
      { status: 401 }
    );
  }

  let body: { name?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Yanlış sorğu formatı." },
      { status: 400 }
    );
  }

  try {
    const organization = await createOrganizationForUser(
      auth.user,
      typeof body.name === "string" ? body.name : "",
      auth.tokenHash
    );
    return NextResponse.json(
      {
        organization,
        activeOrganizationId: organization.id,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/organizations failed:", err);
    return NextResponse.json(
      { error: "Təşkilat yaradılarkən xəta baş verdi." },
      { status: 503 }
    );
  }
}
