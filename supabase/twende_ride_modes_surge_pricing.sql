-- TWENDE ride modes and demand-based surge pricing.
-- Apply in Supabase SQL Editor before using the new booking fields.
alter table public.ride_requests
  add column if not exists ride_mode text not null default 'standard_car',
  add column if not exists surge_multiplier numeric(4,2) not null default 1.00;

alter table public.ride_requests
  drop constraint if exists ride_requests_ride_mode_check;
alter table public.ride_requests
  add constraint ride_requests_ride_mode_check check (ride_mode in (
    'standard_car','comfort_car','premium_car','xl_car','family_car','executive_car',
    'standard_motorcycle','express_motorcycle','delivery_motorcycle',
    'scheduled_ride','airport_transfer','hospital_ride','school_ride',
    'business_ride','group_ride','accessible_ride'
  ));
alter table public.ride_requests
  drop constraint if exists ride_requests_surge_multiplier_check;
alter table public.ride_requests
  add constraint ride_requests_surge_multiplier_check check (surge_multiplier >= 1 and surge_multiplier <= 1.50);

create or replace function public.get_twende_surge_multiplier(p_service_type text)
returns numeric
language plpgsql
security definer
set search_path=public
as $$
declare
  v_service text:=lower(trim(coalesce(p_service_type,'')));
  v_demand integer:=0;
  v_supply integer:=0;
  v_ratio numeric:=0;
begin
  if v_service not in ('car','motorcycle') then
    raise exception 'Unsupported TWENDE service type';
  end if;
  select count(*)::integer into v_demand
  from public.ride_requests
  where service_type=v_service
    and status='pending'
    and created_at >= now()-interval '15 minutes';

  select count(*)::integer into v_supply
  from public.driver_vehicles
  where vehicle_type=v_service
    and approval_status='approved'
    and is_online=true;

  if v_supply=0 then return 1.00; end if;
  v_ratio:=v_demand::numeric/greatest(v_supply,1);
  return case
    when v_ratio < 0.50 then 1.00
    when v_ratio < 1.00 then 1.10
    when v_ratio < 1.50 then 1.20
    when v_ratio < 2.00 then 1.30
    else 1.50
  end;
end;
$$;

revoke all on function public.get_twende_surge_multiplier(text) from public;
grant execute on function public.get_twende_surge_multiplier(text) to anon,authenticated;

select 'TWENDE ride modes and surge pricing migration ready' as status;
