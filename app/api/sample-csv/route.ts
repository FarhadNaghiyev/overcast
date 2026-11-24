import { connection, type NextRequest } from "next/server";
import { SAMPLE_AWS_CSV, SAMPLE_AZURE_CSV } from "@/lib/business/sample-csvs";

export async function GET(request: NextRequest) {
  await connection();
  const provider = request.nextUrl.searchParams.get("provider")?.toLowerCase();
  const isAws = provider === "aws";
  const content = isAws ? SAMPLE_AWS_CSV : SAMPLE_AZURE_CSV;
  const filename = isAws
    ? "sample-aws-cur-export.csv"
    : "sample-azure-cost-export.csv";

  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
