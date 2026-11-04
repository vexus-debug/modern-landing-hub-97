ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS checked_in_at timestamptz,
  ADD COLUMN IF NOT EXISTS called_at timestamptz,
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS visit_reason text;

CREATE INDEX IF NOT EXISTS appointments_date_status_idx ON public.appointments (appointment_date, status);
CREATE INDEX IF NOT EXISTS appointments_staff_id_idx ON public.appointments (staff_id);
CREATE INDEX IF NOT EXISTS appointments_patient_id_idx ON public.appointments (patient_id);

CREATE TABLE public.staff_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL,
  is_working boolean NOT NULL DEFAULT true,
  shift_start time NOT NULL DEFAULT '09:00',
  shift_end time NOT NULL DEFAULT '17:00',
  break_start time,
  break_end time,
  chair text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (staff_id, day_of_week)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_schedules TO authenticated;
GRANT ALL ON public.staff_schedules TO service_role;

ALTER TABLE public.staff_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clinic staff can read schedules" ON public.staff_schedules FOR SELECT TO authenticated
  USING (NOT public.has_role((select auth.uid()), 'associate_dentist'::app_role));
CREATE POLICY "Admins insert schedules" ON public.staff_schedules FOR INSERT TO authenticated
  WITH CHECK (public.has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins update schedules" ON public.staff_schedules FOR UPDATE TO authenticated
  USING (public.has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins delete schedules" ON public.staff_schedules FOR DELETE TO authenticated
  USING (public.has_role((select auth.uid()), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.validate_staff_schedule()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.day_of_week < 0 OR NEW.day_of_week > 6 THEN RAISE EXCEPTION 'day_of_week must be 0-6'; END IF;
  IF NEW.shift_end <= NEW.shift_start THEN RAISE EXCEPTION 'Shift end must be after shift start'; END IF;
  IF NEW.break_start IS NOT NULL AND NEW.break_end IS NOT NULL AND NEW.break_end <= NEW.break_start THEN
    RAISE EXCEPTION 'Break end must be after break start'; END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER validate_staff_schedule_trg BEFORE INSERT OR UPDATE ON public.staff_schedules
  FOR EACH ROW EXECUTE FUNCTION public.validate_staff_schedule();
CREATE TRIGGER update_staff_schedules_updated_at BEFORE UPDATE ON public.staff_schedules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();