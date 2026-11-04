ALTER TABLE public.ld_work_types
  ADD COLUMN IF NOT EXISTS domain text NOT NULL DEFAULT 'fixed',
  ADD COLUMN IF NOT EXISTS min_units integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS per_unit boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS tier_prices jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.ld_inventory
  ADD COLUMN IF NOT EXISTS material_kind text NOT NULL DEFAULT 'consumable';

ALTER TABLE public.ld_shade_library
  ADD COLUMN IF NOT EXISTS guide text NOT NULL DEFAULT 'VITA Classical',
  ADD COLUMN IF NOT EXISTS zones jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS stump_recipe text,
  ADD COLUMN IF NOT EXISTS firing_notes text,
  ADD COLUMN IF NOT EXISTS glaze_notes text;

ALTER TABLE public.ld_outsourced_cases
  ADD COLUMN IF NOT EXISTS inspection jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS resend_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.ld_pickup_schedules
  ADD COLUMN IF NOT EXISTS tray_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cast_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS urgency text NOT NULL DEFAULT 'normal';

CREATE TABLE public.ld_addons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'addon',
  amount numeric NOT NULL DEFAULT 0,
  is_percent boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ld_addons TO authenticated;
GRANT ALL ON public.ld_addons TO service_role;
ALTER TABLE public.ld_addons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read ld_addons" ON public.ld_addons FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin and lab_tech manage ld_addons" ON public.ld_addons FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'lab_technician'))
  WITH CHECK (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'lab_technician'));

CREATE TABLE public.ld_material_lots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id uuid REFERENCES public.ld_inventory(id) ON DELETE CASCADE,
  lot_number text NOT NULL,
  expiry_date date,
  ce_iso_mark text,
  quantity numeric NOT NULL DEFAULT 0,
  specs jsonb NOT NULL DEFAULT '{}'::jsonb,
  recalled boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ld_material_lots_inventory_idx ON public.ld_material_lots(inventory_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ld_material_lots TO authenticated;
GRANT ALL ON public.ld_material_lots TO service_role;
ALTER TABLE public.ld_material_lots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can read ld_material_lots" ON public.ld_material_lots FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin and lab_tech manage ld_material_lots" ON public.ld_material_lots FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'lab_technician'))
  WITH CHECK (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'lab_technician'));

CREATE TABLE public.ld_external_lab_bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_lab_id uuid NOT NULL REFERENCES public.ld_external_labs(id) ON DELETE CASCADE,
  amount numeric NOT NULL DEFAULT 0,
  bill_date date NOT NULL DEFAULT current_date,
  due_date date,
  reference text,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ld_external_lab_bills_lab_idx ON public.ld_external_lab_bills(external_lab_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ld_external_lab_bills TO authenticated;
GRANT ALL ON public.ld_external_lab_bills TO service_role;
ALTER TABLE public.ld_external_lab_bills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Lab staff read ld_external_lab_bills" ON public.ld_external_lab_bills FOR SELECT TO authenticated
  USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'lab_technician'));
CREATE POLICY "Admin and lab_tech manage ld_external_lab_bills" ON public.ld_external_lab_bills FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'lab_technician'))
  WITH CHECK (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'lab_technician'));

CREATE OR REPLACE FUNCTION public.ld_touch_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER ld_addons_touch BEFORE UPDATE ON public.ld_addons FOR EACH ROW EXECUTE FUNCTION public.ld_touch_updated_at();
CREATE TRIGGER ld_material_lots_touch BEFORE UPDATE ON public.ld_material_lots FOR EACH ROW EXECUTE FUNCTION public.ld_touch_updated_at();
CREATE TRIGGER ld_external_lab_bills_touch BEFORE UPDATE ON public.ld_external_lab_bills FOR EACH ROW EXECUTE FUNCTION public.ld_touch_updated_at();