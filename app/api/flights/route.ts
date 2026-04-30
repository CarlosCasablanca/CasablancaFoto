import { NextRequest, NextResponse } from "next/server";
import { getFlightStatus } from "@/lib/flightProviders";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const flightNumber = searchParams.get("flightNumber");
  const travelDate = searchParams.get("travelDate");

  if (!flightNumber || !travelDate) {
    return NextResponse.json({ error: "flightNumber and travelDate are required" }, { status: 400 });
  }

  try {
    const flight = await getFlightStatus({ flightNumber, travelDate });
    return NextResponse.json({ flight });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown flight lookup error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
