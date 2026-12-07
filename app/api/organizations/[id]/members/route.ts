import { connection, NextResponse, type NextRequest } from "next/server";
import { AuthError, getAuthContext } from "@/lib/business/auth-service";
import {
  addMemberToOrganization,
  removeMemberFromOrganization,
} from "@/lib/business/organization-service";
import { isValidUuid } from "@/lib/http/cors";

export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/organizations/[id]/members">
) {
  await connection();

  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json(
      { error: "Daxil olmaq tələb olunur." },
      { status: 401 }
    );
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Təşkilat tapılmadı." },
      { status: 404 }
    );
  }

  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Yanlış sorğu formatı." },
      { status: 400 }
    );
  }

  try {
    const organization = await addMemberToOrganization(
      id,
      auth.user,
      typeof body.email === "string" ? body.email : ""
    );
    return NextResponse.json({ organization }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(`POST /api/organizations/${id}/members failed:`, err);
    return NextResponse.json(
      { error: "İstifadəçi əlavə edilərkən xəta baş verdi." },
      { status: 503 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  ctx: RouteContext<"/api/organizations/[id]/members">
) {
  await connection();

  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json(
      { error: "Daxil olmaq tələb olunur." },
      { status: 401 }
    );
  }

  const { id } = await ctx.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Təşkilat tapılmadı." },
      { status: 404 }
    );
  }

  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Yanlış sorğu formatı." },
      { status: 400 }
    );
  }

  try {
    const organization = await removeMemberFromOrganization(
      id,
      auth.user,
      typeof body.email === "string" ? body.email : ""
    );
    return NextResponse.json({ organization }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(`DELETE /api/organizations/${id}/members failed:`, err);
    return NextResponse.json(
      { error: "İstifadəçi silinərkən xəta baş verdi." },
      { status: 503 }
    );
  }
}
