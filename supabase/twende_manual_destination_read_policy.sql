-- TWENDE: allow passengers to read active approved manual destinations.
-- Run this migration before deploying the matching passenger-app update.
DROP POLICY IF EXISTS twende_manual_destinations_public_read_active
ON public.twende_manual_destinations;

GRANT SELECT ON TABLE public.twende_manual_destinations TO anon, authenticated;

CREATE POLICY twende_manual_destinations_public_read_active
ON public.twende_manual_destinations
FOR SELECT
TO anon, authenticated
USING (is_active = TRUE);

-- The passenger fare calculator calls this SECURITY DEFINER boundary check.
GRANT EXECUTE ON FUNCTION public.twende_is_inside_mufumbwe(double precision, double precision)
TO anon, authenticated;

-- Confirm the policy and the current active destination count.
SELECT
  COUNT(*) FILTER (WHERE is_active) AS active_destinations,
  COUNT(*) AS total_destinations
FROM public.twende_manual_destinations;
