export type FlightStatus = "scheduled" | "delayed" | "airborne" | "landed" | "cancelled";

export interface FlightSnapshot {
  flightNumber: string;
  travelDate: string;
  departureAirport: string;
  arrivalAirport: string;
  scheduledDeparture: string;
  scheduledArrival: string;
  status: FlightStatus;
  lastUpdated: string;
}

export interface FamilyFlightRow {
  id: string;
  name: string;
  flight_number: string;
  travel_date: string;
}
