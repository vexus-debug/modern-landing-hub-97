ALTER TABLE public.dental_chart_entries ADD COLUMN IF NOT EXISTS surfaces text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.treatment_plan_procedures
  ADD COLUMN IF NOT EXISTS phase integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS discount numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS insurance_coverage numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS surfaces text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.treatment_plans
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS presented_at timestamptz,
  ADD COLUMN IF NOT EXISTS accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS accepted_by_name text,
  ADD COLUMN IF NOT EXISTS acceptance_signature text;
ALTER TABLE public.prescriptions
  ADD COLUMN IF NOT EXISTS doctor_signature text,
  ADD COLUMN IF NOT EXISTS signed_at timestamptz;
ALTER TABLE public.prescription_medications ADD COLUMN IF NOT EXISTS route text NOT NULL DEFAULT 'Oral';
ALTER TABLE public.patient_consent_forms ADD COLUMN IF NOT EXISTS signature_data text;
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS genotype text,
  ADD COLUMN IF NOT EXISTS insurance_provider text,
  ADD COLUMN IF NOT EXISTS clinical_alerts text;

CREATE INDEX IF NOT EXISTS idx_dental_chart_entries_patient ON public.dental_chart_entries(patient_id);
CREATE INDEX IF NOT EXISTS idx_tpp_plan ON public.treatment_plan_procedures(plan_id);
CREATE INDEX IF NOT EXISTS idx_treatment_plans_patient ON public.treatment_plans(patient_id);
CREATE INDEX IF NOT EXISTS idx_treatment_plans_status ON public.treatment_plans(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON public.prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_dentist_date ON public.prescriptions(dentist_id, prescription_date DESC);
CREATE INDEX IF NOT EXISTS idx_prescription_meds_rx ON public.prescription_medications(prescription_id);
CREATE INDEX IF NOT EXISTS idx_patient_consent_forms_patient ON public.patient_consent_forms(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_images_patient ON public.patient_images(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_documents_patient ON public.patient_documents(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_date ON public.appointments(patient_id, appointment_date DESC);