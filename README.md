# Private Family Flight Tracker (Next.js + Supabase)

A simple private dashboard for tracking family flights.

## Features
- Add family member + flight number + date
- Persist assignments in Supabase (`family_flights` table)
- Lookup status through **Next.js API route** (`/api/flights`)
- Start with mock data, switch later to real providers (AeroDataBox or Aviationstack)

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy env file and fill values:
   ```bash
   cp .env.example .env
   ```
3. In Supabase SQL editor, run `supabase/schema.sql`.
4. Start app:
   ```bash
   npm run dev
   ```

## Flight provider switching
Set `FLIGHT_PROVIDER`:
- `mock` (default; no real API calls)
- `aviationstack`
- `aerodatabox`

Then provide `FLIGHT_API_KEY` and optional provider-specific host/base URL.

The adapter lives in `lib/flightProviders.ts`, so replacing providers only touches one file.
