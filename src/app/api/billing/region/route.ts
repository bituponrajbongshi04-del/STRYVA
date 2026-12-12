import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const countryCode = (request.headers.get("x-vercel-ip-country") || "US").toUpperCase();
  const currency = countryCode === "IN" ? "INR" : "USD";
  return NextResponse.json(
    { countryCode, currency, regionLabel: currency === "INR" ? "India" : "International" },
    { headers: { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" } }
  );
}
