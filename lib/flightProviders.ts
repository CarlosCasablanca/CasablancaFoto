import { FlightSnapshot } from "@/types/flight";

type FlightLookupArgs = { flightNumber: string; travelDate: string };

function minutesFromNow(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

export async function getMockFlightStatus({ flightNumber, travelDate }: FlightLookupArgs): Promise<FlightSnapshot> {
  const code = flightNumber.replace(/\s/g, "").toUpperCase();
  const statusPool: FlightSnapshot["status"][] = ["scheduled", "delayed", "airborne", "landed", "cancelled"];
  const hash = [...code].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const status = statusPool[hash % statusPool.length];

  return {
    flightNumber: code,
    travelDate,
    departureAirport: code.startsWith("UA") ? "SFO" : "JFK",
    arrivalAirport: code.startsWith("UA") ? "ORD" : "LAX",
    scheduledDeparture: minutesFromNow(120),
    scheduledArrival: minutesFromNow(360),
    status,
    lastUpdated: new Date().toISOString()
  };
}

export async function getFlightStatus(args: FlightLookupArgs): Promise<FlightSnapshot> {
  const provider = (process.env.FLIGHT_PROVIDER ?? "mock").toLowerCase();

  if (provider === "mock") {
    return getMockFlightStatus(args);
  }

  if (provider === "aviationstack") {
    return getAviationstackStatus(args);
  }

  if (provider === "aerodatabox") {
    return getAeroDataBoxStatus(args);
  }

  throw new Error(`Unsupported FLIGHT_PROVIDER: ${provider}`);
}

async function getAviationstackStatus({ flightNumber, travelDate }: FlightLookupArgs): Promise<FlightSnapshot> {
  const apiKey = process.env.FLIGHT_API_KEY;
  const baseUrl = process.env.AVIATIONSTACK_BASE_URL ?? "https://api.aviationstack.com/v1";
  if (!apiKey) throw new Error("Missing FLIGHT_API_KEY for aviationstack provider.");

  const url = `${baseUrl}/flights?access_key=${apiKey}&flight_iata=${encodeURIComponent(flightNumber)}&flight_date=${travelDate}`;
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("Aviationstack request failed.");
  const payload = await response.json();
  const record = payload.data?.[0];
  if (!record) throw new Error("No flight record found from aviationstack.");

  return {
    flightNumber,
    travelDate,
    departureAirport: record.departure?.iata ?? "N/A",
    arrivalAirport: record.arrival?.iata ?? "N/A",
    scheduledDeparture: record.departure?.scheduled ?? "N/A",
    scheduledArrival: record.arrival?.scheduled ?? "N/A",
    status: mapStatus(record.flight_status),
    lastUpdated: new Date().toISOString()
  };
}

async function getAeroDataBoxStatus({ flightNumber, travelDate }: FlightLookupArgs): Promise<FlightSnapshot> {
  const apiKey = process.env.FLIGHT_API_KEY;
  const host = process.env.AERODATABOX_HOST ?? "aerodatabox.p.rapidapi.com";
  if (!apiKey) throw new Error("Missing FLIGHT_API_KEY for aerodatabox provider.");

  const url = `https://${host}/flights/number/${encodeURIComponent(flightNumber)}/${travelDate}`;
  const response = await fetch(url, {
    headers: {
      "x-rapidapi-key": apiKey,
      "x-rapidapi-host": host
    },
    cache: "no-store"
  });
  if (!response.ok) throw new Error("AeroDataBox request failed.");
  const payload = await response.json();
  const record = payload?.[0];
  if (!record) throw new Error("No flight record found from aerodatabox.");

  return {
    flightNumber,
    travelDate,
    departureAirport: record.departure?.airport?.iata ?? "N/A",
    arrivalAirport: record.arrival?.airport?.iata ?? "N/A",
    scheduledDeparture: record.departure?.scheduledTime?.local ?? "N/A",
    scheduledArrival: record.arrival?.scheduledTime?.local ?? "N/A",
    status: mapStatus(record.status),
    lastUpdated: new Date().toISOString()
  };
}

function mapStatus(raw: string | undefined): FlightSnapshot["status"] {
  const normalized = (raw ?? "").toLowerCase();
  if (normalized.includes("delay")) return "delayed";
  if (normalized.includes("air") || normalized.includes("en-route")) return "airborne";
  if (normalized.includes("land")) return "landed";
  if (normalized.includes("cancel")) return "cancelled";
  return "scheduled";
}
