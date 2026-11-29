-- TWENDE standard ride-mode migration (NO surge pricing).
-- Apply manually in Supabase SQL Editor after reviewing the live schema.
-- Keeps the 16 ride modes while using only taxi_fare_settings standard tariffs.

alter table public.ride_requests
  add column if not exists ride_mode text not null default 'standard_car';

alter table public.ride_requests
  drop constraint if exists ride_requests_ride_mode_check;

alter table public.ride_requests
  add constraint ride_requests_ride_mode_check check (ride_mode in (
    'standard_car','comfort_car','premium_car','xl_car','family_car','executive_car',
    'standard_motorcycle','express_motorcycle','delivery_motorcycle',
    'scheduled_ride','airport_transfer','hospital_ride','school_ride',
    'business_ride','group_ride','accessible_ride'
  ));

-- Disable the obsolete demand-pricing function if it was previously installed.
revoke all on function public.get_twende_surge_multiplier(text) from public, anon, authenticated;
drop function if exists public.get_twende_surge_multiplier(text);

-- Remove the unused multiplier field so new bookings cannot store surge pricing.
alter table public.ride_requests
  drop constraint if exists ride_requests_surge_multiplier_check;

alter table public.ride_requests
  drop column if exists surge_multiplier;

select 'TWENDE standard ride modes ready; surge pricing disabled' as status;
