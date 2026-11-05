CREATE INDEX IF NOT EXISTS ld_cases_case_number_desc_idx ON public.ld_cases (case_number DESC);
CREATE INDEX IF NOT EXISTS ld_cases_client_id_idx ON public.ld_cases (client_id);
CREATE INDEX IF NOT EXISTS ld_cases_assigned_technician_id_idx ON public.ld_cases (assigned_technician_id);
CREATE INDEX IF NOT EXISTS ld_cases_work_type_id_idx ON public.ld_cases (work_type_id);
CREATE INDEX IF NOT EXISTS ld_cases_status_idx ON public.ld_cases (status);
DROP POLICY IF EXISTS "Non-rider staff can read ld_cases" ON public.ld_cases;
CREATE POLICY "Non-rider staff can read ld_cases" ON public.ld_cases
  FOR SELECT TO authenticated USING (NOT (SELECT public.ld_is_rider_only((SELECT auth.uid()))));