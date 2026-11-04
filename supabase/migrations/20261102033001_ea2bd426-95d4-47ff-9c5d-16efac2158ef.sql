CREATE TABLE public.insurance_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  insurer text NOT NULL DEFAULT '',
  policy_number text NOT NULL DEFAULT '',
  preauth_code text NOT NULL DEFAULT '',
  claimed_amount numeric NOT NULL DEFAULT 0,
  approved_amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','approved','rejected','settled')),
  submitted_at date NOT NULL DEFAULT current_date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.estimates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  items jsonb NOT NULL DEFAULT '[]',
  discount_type text NOT NULL DEFAULT 'percent' CHECK (discount_type IN ('percent','fixed')),
  discount_value numeric NOT NULL DEFAULT 0,
  total_amount numeric NOT NULL DEFAULT 0,
  valid_until date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','accepted','converted','expired')),
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.payment_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  total_amount numeric NOT NULL DEFAULT 0,
  deposit numeric NOT NULL DEFAULT 0,
  installments integer NOT NULL DEFAULT 3 CHECK (installments > 0),
  frequency text NOT NULL DEFAULT 'monthly' CHECK (frequency IN ('weekly','biweekly','monthly')),
  paid_amount numeric NOT NULL DEFAULT 0,
  start_date date NOT NULL DEFAULT current_date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.insurance_claims, public.estimates, public.payment_plans TO authenticated;
GRANT ALL ON public.insurance_claims, public.estimates, public.payment_plans TO service_role;
CREATE INDEX idx_insurance_claims_patient ON public.insurance_claims(patient_id);
CREATE INDEX idx_insurance_claims_status ON public.insurance_claims(status, submitted_at DESC);
CREATE INDEX idx_estimates_patient ON public.estimates(patient_id);
CREATE INDEX idx_payment_plans_patient ON public.payment_plans(patient_id);
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['insurance_claims','estimates','payment_plans'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format($p$CREATE POLICY "Staff read %1$s" ON public.%1$I FOR SELECT TO authenticated USING (
      NOT public.has_role(auth.uid(),'associate_dentist') OR EXISTS (SELECT 1 FROM public.patients p WHERE p.id = %1$I.patient_id AND p.created_by_staff_id = public.get_current_staff_id()))$p$, t);
    EXECUTE format($p$CREATE POLICY "Billing staff insert %1$s" ON public.%1$I FOR INSERT TO authenticated WITH CHECK (
      public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'dentist') OR public.has_role(auth.uid(),'receptionist') OR public.has_role(auth.uid(),'accountant'))$p$, t);
    EXECUTE format($p$CREATE POLICY "Billing staff update %1$s" ON public.%1$I FOR UPDATE TO authenticated USING (
      public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'dentist') OR public.has_role(auth.uid(),'receptionist') OR public.has_role(auth.uid(),'accountant'))$p$, t);
    EXECUTE format($p$CREATE POLICY "Admins delete %1$s" ON public.%1$I FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'))$p$, t);
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated BEFORE UPDATE ON public.%1$I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column()', t);
  END LOOP;
END $$;