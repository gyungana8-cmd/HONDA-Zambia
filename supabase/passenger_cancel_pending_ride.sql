-- Allow a passenger to cancel only their own still-pending taxi request.
-- Apply in the Supabase SQL Editor after the TWENDE passenger booking policies.
drop policy if exists "Passengers can cancel their pending rides" on public.ride_requests;
create policy "Passengers can cancel their pending rides"
on public.ride_requests
for update
to authenticated
using (
  rider_id = auth.uid()
  and status = 'pending'
)
with check (
  rider_id = auth.uid()
  and status = 'cancelled'
  and driver_id is null
);
