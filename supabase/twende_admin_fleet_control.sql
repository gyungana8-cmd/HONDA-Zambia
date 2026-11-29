-- TWENDE administrator fleet availability control
-- Apply once in the Supabase SQL Editor after twende_admin_specialist_roles.sql.
create or replace function public.twende_admin_set_vehicle_online(
  p_vehicle_id uuid,
  p_online boolean
) returns void
language plpgsql
security definer
set search_path=public
as $$
begin
  if not (
    public.twende_admin_has_permission('fleet.review')
    or public.twende_admin_has_permission('fleet.view')
  ) then
    raise exception 'Fleet management permission required';
  end if;
  if p_online is null then raise exception 'Online status is required'; end if;
  update public.driver_vehicles
     set is_online=p_online
   where id=p_vehicle_id
     and approval_status='approved';
  if not found then
    raise exception 'Approved vehicle not found';
  end if;
end;
$$;

revoke all on function public.twende_admin_set_vehicle_online(uuid,boolean) from public;
grant execute on function public.twende_admin_set_vehicle_online(uuid,boolean) to authenticated;

select 'TWENDE administrator fleet control migration ready' as status;
