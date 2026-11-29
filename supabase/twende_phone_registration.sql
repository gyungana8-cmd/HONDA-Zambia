-- TWENDE phone/password registration and partner approval support.
-- Run this migration in Supabase SQL Editor. Also disable phone confirmations
-- under Authentication > Providers > Phone so Supabase does not issue an OTP.
alter table public.twende_partner_applications alter column email drop not null;

create or replace function public.twende_submit_partner_application(
  p_partner_type text,
  p_vehicle_types text[] default '{}'
) returns uuid
language plpgsql security definer set search_path=public,auth as $$
declare v_id uuid; v_name text; v_phone text; v_email text; v_types text[];
begin
  if auth.uid() is null then raise exception 'Sign in before submitting a partner application'; end if;
  if p_partner_type not in ('driver','vehicle_owner') then raise exception 'Invalid partner type'; end if;
  select coalesce(nullif(trim(p.full_name),''),u.email,'TWENDE Partner'),
         coalesce(nullif(trim(p.phone),''),u.phone),
         lower(u.email)
    into v_name,v_phone,v_email
  from auth.users u left join public.profiles p on p.id=u.id
  where u.id=auth.uid();
  if v_phone is null or trim(v_phone)='' then
    raise exception 'Add a contact phone number to your profile before applying';
  end if;
  v_types:=coalesce(p_vehicle_types,'{}');
  if p_partner_type='vehicle_owner' and
    (cardinality(v_types)=0 or not (v_types <@ array['car','motorcycle']::text[])) then
    raise exception 'Select car, motorcycle or both vehicle categories';
  end if;
  insert into public.twende_partner_applications as current_app
    (user_id,partner_type,vehicle_types,applicant_name,phone,email)
  values(auth.uid(),p_partner_type,
    case when p_partner_type='driver' then '{}' else v_types end,
    v_name,v_phone,coalesce(v_email,'phone:'||v_phone))
  on conflict(user_id,partner_type) do update set
    applicant_name=excluded.applicant_name,
    phone=excluded.phone,
    email=excluded.email,
    vehicle_types=case when current_app.application_status in ('rejected','dismissed')
      then excluded.vehicle_types else current_app.vehicle_types end,
    application_status=case when current_app.application_status in ('rejected','dismissed')
      then 'pending' else current_app.application_status end,
    account_status=case when current_app.application_status in ('rejected','dismissed')
      then 'pending' else current_app.account_status end,
    updated_at=now()
  returning id into v_id;
  return v_id;
end; $$;

revoke all on function public.twende_submit_partner_application(text,text[]) from public;
grant execute on function public.twende_submit_partner_application(text,text[]) to authenticated;

-- Pending driver applications never count as approved driver access.
-- Online and ride acceptance remain protected by the existing lifecycle
-- functions, which require approved + active partner status and approved vehicles.
select 'TWENDE phone registration migration ready' as status;
