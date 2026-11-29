-- TWENDE: allow passengers to read active approved manual destinations.
-- Run this migration before deploying the matching passenger-app update.
DROP POLICY IF EXISTS twende_manual_destinations_public_read_active
ON public.twende_manual_destinations;

CREATE POLICY twende_manual_destinations_public_read_active
ON public.twende_manual_destinations
FOR SELECT
TO anon, authenticated
USING (is_active = TRUE);

-- Confirm the policy and the current active destination count.
SELECT
  COUNT(*) FILTER (WHERE is_active) AS active_destinations,
  COUNT(*) AS total_destinations
FROM public.twende_manual_destinations;
