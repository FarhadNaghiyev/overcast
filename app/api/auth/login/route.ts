import { connection, NextResponse, type NextRequest } from "next/server";
import {
  AuthError,
  buildSessionCookieOptions,
  loginUser,
  SESSION_TTL_SECONDS,
} from "@/lib/business/auth-service";

export async function POST(request: NextRequest) {
  await connection();

  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Yanlış sorğu formatı." },
      { status: 400 }
    );
  }

  try {
    const { rawToken, auth } = await loginUser({
      email: typeof body.email === "string" ? body.email : "",
      password: typeof body.password === "string" ? body.password : "",
    });

    const response = NextResponse.json(auth, {
      status: 200,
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
    console.error("POST /api/auth/login failed:", err);
    return NextResponse.json(
      {
        error:
          "Giriş hazırda mümkün deyil. Zəhmət olmasa bir az sonra yenidən cəhd edin.",
      },
      { status: 503 }
    );
  }
}
