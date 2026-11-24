import { connection } from "next/server";
import { pingDb } from "@/lib/dal/mongodb";

export async function GET() {
  await connection();
  const dbHealthy = await pingDb();
  const status = dbHealthy ? "Healthy" : "Unhealthy";

  return Response.json(
    {
      status,
      checks: {
        db: status,
      },
    },
    { status: dbHealthy ? 200 : 503 }
  );
}
