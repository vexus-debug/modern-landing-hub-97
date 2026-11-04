CREATE OR REPLACE FUNCTION public.ld_is_rider_only(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_uid,'dispatch_rider')
    AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_uid AND role IN ('admin','lab_manager','lab_technician','lab_entry_clerk'));
$$;

DROP POLICY IF EXISTS "Authenticated can read ld_cases" ON public.ld_cases;
CREATE POLICY "Non-rider staff can read ld_cases" ON public.ld_cases
  FOR SELECT TO authenticated USING (NOT public.ld_is_rider_only(auth.uid()));

CREATE OR REPLACE FUNCTION public.ld_rider_cases()
RETURNS TABLE (
  id uuid, case_number text, client_id uuid, status text, production_stage text, due_date date, received_date date,
  completed_date date, delivered_date date, is_urgent boolean, patient_name text, work_type_name text, doctor_name text,
  instructions text, delivery_method text, delivery_notes text, courier_name text, tracking_number text,
  assigned_technician_id uuid, qc_passed boolean, created_at timestamptz, client jsonb, technician jsonb, work_type jsonb
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.case_number, c.client_id, c.status, c.production_stage, c.due_date, c.received_date,
    c.completed_date, c.delivered_date, c.is_urgent, c.patient_name, c.work_type_name, c.doctor_name,
    c.instructions, c.delivery_method, c.delivery_notes, c.courier_name, c.tracking_number,
    c.assigned_technician_id, c.qc_passed, c.created_at,
    CASE WHEN cl.id IS NULL THEN NULL ELSE jsonb_build_object('clinic_name',cl.clinic_name,'doctor_name',cl.doctor_name,'clinic_code',cl.clinic_code) END,
    CASE WHEN s.id IS NULL THEN NULL ELSE jsonb_build_object('full_name',s.full_name) END,
    CASE WHEN w.id IS NULL THEN NULL ELSE jsonb_build_object('name',w.name) END
  FROM public.ld_cases c
  LEFT JOIN public.ld_clients cl ON cl.id=c.client_id
  LEFT JOIN public.ld_staff s ON s.id=c.assigned_technician_id
  LEFT JOIN public.ld_work_types w ON w.id=c.work_type_id
  WHERE auth.uid() IS NOT NULL AND public.has_role(auth.uid(),'dispatch_rider')
  ORDER BY c.case_number DESC;
$$;
REVOKE ALL ON FUNCTION public.ld_rider_cases() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ld_rider_cases() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ld_is_rider_only(uuid) TO authenticated;