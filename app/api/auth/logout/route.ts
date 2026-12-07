import { connection, NextResponse } from "next/server";
import {
  buildSessionCookieOptions,
  logoutCurrentSession,
} from "@/lib/business/auth-service";

export async function POST() {
  await connection();

  try {
    await logoutCurrentSession();
  } catch (err) {
    console.error("POST /api/auth/logout failed:", err);
  }

  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
  response.cookies.set({
    ...buildSessionCookieOptions(0),
    value: "",
  });
  return response;
}
