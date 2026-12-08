import { connection, NextResponse, type NextRequest } from "next/server";
import {
  AuthError,
  buildSessionCookieOptions,
  SESSION_TTL_SECONDS,
  signUpUser,
} from "@/lib/business/auth-service";

export async function POST(request: NextRequest) {
  await connection();

  let body: {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    organizationName?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Yanlış sorğu formatı." },
      { status: 400 }
    );
  }

  try {
    const { rawToken, auth } = await signUpUser({
      name: typeof body.name === "string" ? body.name : "",
      email: typeof body.email === "string" ? body.email : "",
      password: typeof body.password === "string" ? body.password : "",
      organizationName:
        typeof body.organizationName === "string" ? body.organizationName : "",
    });

    const response = NextResponse.json(auth, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
    response.cookies.set({
      ...buildSessionCookieOptions(SESSION_TTL_SECONDS),
      value: rawToken,
    });
    return response;
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/auth/signup failed:", err);
    return NextResponse.json(
      {
        error:
          "Qeydiyyat hazırda mümkün deyil. Zəhmət olmasa bir az sonra yenidən cəhd edin.",
      },
      { status: 503 }
    );
  }
}
