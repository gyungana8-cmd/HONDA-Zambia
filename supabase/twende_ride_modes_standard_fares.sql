-- TWENDE standard fare configuration. Keep ride_mode as booking metadata while
-- service_type remains the only passenger service choice (car or motorcycle).
-- The 16-option selector is not restored. No surge pricing.
-- Apply after reviewing the live schema in Supabase SQL Editor.

drop function if exists public.get_twende_surge_multiplier(text);

alter table public.ride_requests
  drop constraint if exists ride_requests_surge_multiplier_check;

alter table public.ride_requests
  drop column if exists surge_multiplier;

select service_type, base_fare, per_km, minimum_fare, is_active
from public.taxi_fare_settings
where service_type in ('car','motorcycle')
order by service_type;

select 'TWENDE supports car taxi and motorcycle taxi; ride_mode metadata retained; no surge pricing' as status;
