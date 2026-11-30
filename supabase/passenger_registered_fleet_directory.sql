-- TWENDE passenger fleet directory: all approved Mufumbwe vehicles, including offline.
-- Exposes public-safe vehicle identity and availability only; never returns phone numbers or account IDs.
create or replace function public.get_registered_twende_fleet(
  p_latitude double precision default null,
  p_longitude double precision default null
)
returns table (
  vehicle_id uuid,
  vehicle_type text,
  driver_name text,
  vehicle_make text,
  vehicle_model text,
  plate_number text,
  vehicle_color text,
  vehicle_photo_url text,
  operating_area text,
  is_online boolean,
  distance_km double precision,
  location_updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    v.id,
    v.vehicle_type,
    coalesce(nullif(trim(v.driver_name), ''), 'TWENDE Driver'),
    v.vehicle_make,
    v.vehicle_model,
    v.plate_number,
    v.vehicle_color,
    v.vehicle_photo_url,
    v.operating_area,
    (coalesce(p.is_online, v.is_online, false) = true
      and l.updated_at > now() - interval '2 minutes') as is_online,
    case when p_latitude between -90 and 90 and p_longitude between -180 and 180
      and l.latitude is not null and l.longitude is not null then
      (6371 * acos(least(1.0, greatest(-1.0,
        cos(radians(p_latitude))*cos(radians(l.latitude))*
        cos(radians(l.longitude)-radians(p_longitude))+
        sin(radians(p_latitude))*sin(radians(l.latitude))
      ))))::double precision
    else null end as distance_km,
    l.updated_at
  from public.driver_vehicles v
  left join public.driver_profiles p on p.user_id = v.user_id
  left join lateral (
    select dl.latitude, dl.longitude, dl.updated_at
    from public.driver_locations dl
    where dl.driver_id = v.user_id
    order by dl.updated_at desc
    limit 1
  ) l on true
  where v.approval_status = 'approved'
    and lower(coalesce(v.operating_area, '')) like '%mufumbwe%'
  order by
    (coalesce(p.is_online, v.is_online, false) = true
      and l.updated_at > now() - interval '2 minutes') desc,
    v.vehicle_type,
    v.created_at desc;
$$;

revoke all on function public.get_registered_twende_fleet(double precision,double precision) from public;
grant execute on function public.get_registered_twende_fleet(double precision,double precision) to authenticated;
