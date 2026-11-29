-- TWENDE standard fare configuration only. No surge pricing and no ride modes.
-- Existing service_type remains the sole service selector: car or motorcycle.
-- Apply after reviewing the live schema in Supabase SQL Editor.

alter table public.ride_requests
  drop constraint if exists ride_requests_ride_mode_check;

alter table public.ride_requests
  drop column if exists ride_mode;

drop function if exists public.get_twende_surge_multiplier(text);

alter table public.ride_requests
  drop constraint if exists ride_requests_surge_multiplier_check;

alter table public.ride_requests
  drop column if exists surge_multiplier;

select service_type, base_fare, per_km, minimum_fare, is_active
from public.taxi_fare_settings
where service_type in ('car','motorcycle')
order by service_type;

select 'TWENDE supports car taxi and motorcycle taxi only; no ride modes and no surge pricing' as status;
