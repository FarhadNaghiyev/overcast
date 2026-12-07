import { connection, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/business/auth-service";

export async function GET() {
  await connection();

  try {
    const auth = await getAuthContext();
    if (!auth) {
      return NextResponse.json(
        { error: "Sessiya aktiv deyil." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        user: auth.user,
        organizations: auth.organizations,
        activeOrganizationId: auth.activeOrganizationId,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/auth/me failed:", err);
    return NextResponse.json(
      { error: "Sessiya yoxlanıla bilmədi." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
