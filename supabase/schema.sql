create table if not exists public.family_flights (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  flight_number text not null,
  travel_date date not null,
  created_at timestamptz not null default now()
);

alter table public.family_flights enable row level security;

create policy "Allow anon select family flights"
  on public.family_flights for select
  to anon
  using (true);

create policy "Allow anon insert family flights"
  on public.family_flights for insert
  to anon
  with check (true);
