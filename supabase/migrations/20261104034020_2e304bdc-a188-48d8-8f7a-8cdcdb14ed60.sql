CREATE OR REPLACE FUNCTION public.ld_rider_set_status(_case_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'dispatch_rider') THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF _status NOT IN ('pending','in-progress','ready','delivered') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;
  UPDATE public.ld_cases SET status = _status,
    delivered_date = CASE WHEN _status = 'delivered' THEN COALESCE(delivered_date, current_date) ELSE NULL END
  WHERE id = _case_id;
END $$;
REVOKE ALL ON FUNCTION public.ld_rider_set_status(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ld_rider_set_status(uuid, text) TO authenticated;