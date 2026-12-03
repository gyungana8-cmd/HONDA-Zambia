-- TWENDE passenger-driver fare negotiation
-- Apply this migration in the Supabase SQL Editor after the existing ride-hailing setup.
-- A passenger's initial offer is a proposal. A driver may accept it or submit a counteroffer.
-- The passenger must explicitly accept a counteroffer before a ride is assigned.

create table if not exists public.twende_ride_offers (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.ride_requests(id) on delete cascade,
  driver_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null references public.driver_vehicles(id) on delete cascade,
  offered_fare numeric(10,2) not null check (offered_fare > 0),
  status text not null default 'pending' check (status in ('pending','accepted','declined','superseded')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (ride_id, vehicle_id)
);

create index if not exists twende_ride_offers_ride_status_idx
  on public.twende_ride_offers(ride_id,status,created_at);

alter table public.twende_ride_offers enable row level security;
revoke all on public.twende_ride_offers from anon, authenticated;

create or replace function public.twende_submit_ride_counteroffer(
  p_ride_id uuid, p_vehicle_id uuid, p_offered_fare numeric
) returns uuid
language plpgsql security definer set search_path=public,auth
as $$
declare v_offer_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in as an approved driver'; end if;
  if p_offered_fare is null or p_offered_fare <= 0 then raise exception 'Enter a valid counteroffer'; end if;
  if not exists (
    select 1 from public.driver_vehicles v
    where v.id=p_vehicle_id and v.user_id=auth.uid()
      and v.approval_status='approved' and v.is_online=true
  ) then raise exception 'This vehicle is not approved and online under your driver account'; end if;
  if not exists (
    select 1 from public.ride_requests r
    join public.driver_vehicles v on v.id=p_vehicle_id
    where r.id=p_ride_id and r.status='pending'
      and r.service_type=v.vehicle_type
      and (r.driver_vehicle_id is null or r.driver_vehicle_id=p_vehicle_id)
  ) then raise exception 'This ride is no longer available for your vehicle'; end if;

  insert into public.twende_ride_offers(ride_id,driver_id,vehicle_id,offered_fare,status,created_at,responded_at)
  values(p_ride_id,auth.uid(),p_vehicle_id,round(p_offered_fare,2),'pending',now(),null)
  on conflict (ride_id,vehicle_id) do update
    set offered_fare=excluded.offered_fare,status='pending',created_at=now(),responded_at=null
  returning id into v_offer_id;
  return v_offer_id;
end;
$$;

create or replace function public.twende_list_ride_offers(p_ride_id uuid)
returns table(
  offer_id uuid, offered_fare numeric, offer_status text, created_at timestamptz,
  driver_id uuid, driver_name text, vehicle_make text, vehicle_model text,
  vehicle_color text, plate_number text, vehicle_photo_url text
)
language plpgsql stable security definer set search_path=public,auth
as $$
begin
  if not exists(select 1 from public.ride_requests r where r.id=p_ride_id and r.rider_id=auth.uid()) then
    raise exception 'Only the passenger who created this ride can view its offers';
  end if;
  return query
    select o.id,o.offered_fare,o.status,o.created_at,o.driver_id,
      coalesce(v.driver_name,p.driver_name,'TWENDE Driver'),
      v.vehicle_make,v.vehicle_model,v.vehicle_color,v.plate_number,v.vehicle_photo_url
    from public.twende_ride_offers o
    join public.driver_vehicles v on v.id=o.vehicle_id
    left join public.driver_profiles p on p.user_id=o.driver_id
    where o.ride_id=p_ride_id and o.status='pending'
    order by o.offered_fare asc,o.created_at asc;
end;
$$;

create or replace function public.twende_passenger_accept_ride_offer(p_offer_id uuid)
returns uuid
language plpgsql security definer set search_path=public,auth
as $$
declare v_ride_id uuid; v_driver_id uuid; v_vehicle_id uuid; v_fare numeric;
begin
  if auth.uid() is null then raise exception 'Passenger sign-in required'; end if;
  select o.ride_id,o.driver_id,o.vehicle_id,o.offered_fare
    into v_ride_id,v_driver_id,v_vehicle_id,v_fare
  from public.twende_ride_offers o
  join public.ride_requests r on r.id=o.ride_id
  where o.id=p_offer_id and o.status='pending' and r.rider_id=auth.uid() and r.status='pending'
  for update of o;

  if v_ride_id is null then raise exception 'This offer is no longer available'; end if;

  update public.ride_requests
    set driver_id=v_driver_id,driver_vehicle_id=v_vehicle_id,
        estimated_fare=v_fare,status='accepted',accepted_at=now()
    where id=v_ride_id and rider_id=auth.uid() and status='pending';
  if not found then raise exception 'Ride already accepted or cancelled'; end if;

  update public.twende_ride_offers
    set status=case when id=p_offer_id then 'accepted' else 'superseded' end,
        responded_at=now()
    where ride_id=v_ride_id and status='pending';
  return v_ride_id;
end;
$$;

revoke all on function public.twende_submit_ride_counteroffer(uuid,uuid,numeric) from public;
revoke all on function public.twende_list_ride_offers(uuid) from public;
revoke all on function public.twende_passenger_accept_ride_offer(uuid) from public;
grant execute on function public.twende_submit_ride_counteroffer(uuid,uuid,numeric) to authenticated;
grant execute on function public.twende_list_ride_offers(uuid) to authenticated;
grant execute on function public.twende_passenger_accept_ride_offer(uuid) to authenticated;
