ALTER TABLE public.inventory ADD COLUMN IF NOT EXISTS image_url text, ADD COLUMN IF NOT EXISTS sku text, ADD COLUMN IF NOT EXISTS unit_cost numeric NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS expiry_date date;

CREATE TABLE public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_person text, phone text, email text, address text,
  rating integer NOT NULL DEFAULT 3 CHECK (rating BETWEEN 1 AND 5),
  payment_terms text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  po_number text NOT NULL DEFAULT ('PO-' || to_char(now(),'YYYYMMDD-HH24MISS')),
  order_date date NOT NULL DEFAULT current_date,
  expected_date date, received_date date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','ordered','received','cancelled')),
  items jsonb NOT NULL DEFAULT '[]',
  total_amount numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.inventory_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id uuid NOT NULL REFERENCES public.inventory(id) ON DELETE CASCADE,
  change_type text NOT NULL CHECK (change_type IN ('restock','use','waste','adjustment')),
  quantity_change numeric NOT NULL,
  previous_quantity numeric NOT NULL DEFAULT 0,
  new_quantity numeric NOT NULL DEFAULT 0,
  reason text,
  patient_id uuid REFERENCES public.patients(id) ON DELETE SET NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.treatment_material_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  treatment_name text NOT NULL,
  inventory_id uuid NOT NULL REFERENCES public.inventory(id) ON DELETE CASCADE,
  quantity_required numeric NOT NULL DEFAULT 1,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.suppliers, public.purchase_orders, public.inventory_logs, public.treatment_material_recipes TO authenticated;
GRANT ALL ON public.suppliers, public.purchase_orders, public.inventory_logs, public.treatment_material_recipes TO service_role;

CREATE INDEX idx_po_supplier ON public.purchase_orders(supplier_id);
CREATE INDEX idx_po_status ON public.purchase_orders(status, order_date DESC);
CREATE INDEX idx_inv_logs_item ON public.inventory_logs(inventory_id, created_at DESC);
CREATE INDEX idx_inv_logs_type ON public.inventory_logs(change_type, created_at DESC);
CREATE INDEX idx_inv_logs_patient ON public.inventory_logs(patient_id);
CREATE INDEX idx_recipes_treatment ON public.treatment_material_recipes(treatment_name);
CREATE INDEX idx_recipes_inventory ON public.treatment_material_recipes(inventory_id);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['suppliers','purchase_orders','inventory_logs','treatment_material_recipes'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format($p$CREATE POLICY "Staff read %1$s" ON public.%1$I FOR SELECT TO authenticated USING (NOT public.has_role(auth.uid(),'associate_dentist') OR public.has_role(auth.uid(),'admin'))$p$, t);
    EXECUTE format($p$CREATE POLICY "Staff insert %1$s" ON public.%1$I FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'dentist') OR public.has_role(auth.uid(),'receptionist') OR public.has_role(auth.uid(),'accountant') OR public.has_role(auth.uid(),'assistant') OR public.has_role(auth.uid(),'hygienist'))$p$, t);
    EXECUTE format($p$CREATE POLICY "Staff update %1$s" ON public.%1$I FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'dentist') OR public.has_role(auth.uid(),'receptionist') OR public.has_role(auth.uid(),'accountant'))$p$, t);
    EXECUTE format($p$CREATE POLICY "Admins delete %1$s" ON public.%1$I FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'))$p$, t);
  END LOOP;
END $$;

CREATE TRIGGER trg_suppliers_updated BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_po_updated BEFORE UPDATE ON public.purchase_orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_recipes_updated BEFORE UPDATE ON public.treatment_material_recipes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();