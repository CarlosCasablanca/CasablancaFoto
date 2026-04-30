"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { FamilyFlightRow, FlightSnapshot } from "@/types/flight";

type DashboardRow = FamilyFlightRow & { live?: FlightSnapshot; error?: string };

export default function HomePage() {
  const [rows, setRows] = useState<DashboardRow[]>([]);
  const [name, setName] = useState("");
  const [flightNumber, setFlightNumber] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [saving, setSaving] = useState(false);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    void loadFamilyFlights();
  }, []);

  async function loadFamilyFlights() {
    const { data, error } = await supabase
      .from("family_flights")
      .select("id,name,flight_number,travel_date")
      .order("name", { ascending: true });

    if (error) {
      console.error(error);
      return;
    }

    const base = (data ?? []) as FamilyFlightRow[];
    const withStatus = await Promise.all(
      base.map(async (row) => {
        try {
          const response = await fetch(`/api/flights?flightNumber=${encodeURIComponent(row.flight_number)}&travelDate=${row.travel_date}`);
          const json = await response.json();
          return { ...row, live: json.flight as FlightSnapshot, error: json.error as string | undefined };
        } catch {
          return { ...row, error: "Unable to fetch status" };
        }
      })
    );

    setRows(withStatus);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);

    const payload = {
      name: name.trim(),
      flight_number: flightNumber.trim().toUpperCase(),
      travel_date: travelDate || today
    };

    const { error } = await supabase.from("family_flights").insert(payload);
    setSaving(false);

    if (error) {
      alert(error.message);
      return;
    }

    setName("");
    setFlightNumber("");
    setTravelDate("");
    await loadFamilyFlights();
  }

  return (
    <main className="container">
      <h1>Private Family Flight Tracker</h1>
      <p className="small">Status source: <code>{process.env.NEXT_PUBLIC_FLIGHT_PROVIDER_HINT ?? "mock"}</code></p>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Add family traveler</h2>
        <form onSubmit={handleSubmit} className="grid grid-2">
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ava Smith" required />
          </label>
          <label>
            Flight number
            <input value={flightNumber} onChange={(e) => setFlightNumber(e.target.value)} placeholder="UA 123" required />
          </label>
          <label>
            Travel date
            <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} min={today} required />
          </label>
          <div style={{ alignSelf: "end" }}>
            <button disabled={saving}>{saving ? "Saving..." : "Save traveler + flight"}</button>
          </div>
        </form>
      </section>

      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ marginTop: 0 }}>Dashboard</h2>
          <button className="secondary" onClick={() => void loadFamilyFlights()}>Refresh statuses</button>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Name</th><th>Flight</th><th>Route</th><th>Schedule</th><th>Status</th><th>Last updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td>{row.flight_number}<br/><span className="small">{row.travel_date}</span></td>
                  <td>{row.live?.departureAirport ?? "-"} → {row.live?.arrivalAirport ?? "-"}</td>
                  <td>
                    <div>Dep: {formatDateTime(row.live?.scheduledDeparture)}</div>
                    <div>Arr: {formatDateTime(row.live?.scheduledArrival)}</div>
                  </td>
                  <td>
                    {row.live?.status ? (
                      <span className={`status-pill status-${row.live.status}`}>{row.live.status}</span>
                    ) : (
                      <span className="small">{row.error ?? "No status"}</span>
                    )}
                  </td>
                  <td>{formatDateTime(row.live?.lastUpdated)}</td>
                </tr>
              ))}
              {!rows.length && (
                <tr><td colSpan={6} className="small">No family flights yet. Add one above.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function formatDateTime(raw?: string) {
  if (!raw || raw === "N/A") return "-";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString();
}
