CREATE TABLE public.ld_work_type_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_type_id uuid NOT NULL REFERENCES public.ld_work_types(id) ON DELETE CASCADE,
  base_price numeric NOT NULL DEFAULT 0,
  allocation_price numeric,
  effective_from date NOT NULL DEFAULT current_date,
  effective_to date,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ld_work_type_prices TO authenticated;
GRANT ALL ON public.ld_work_type_prices TO service_role;
ALTER TABLE public.ld_work_type_prices ENABLE ROW LEVEL SECURITY;
CREATE INDEX ld_work_type_prices_wt_from_idx ON public.ld_work_type_prices (work_type_id, effective_from DESC);

CREATE POLICY "Lab staff view standard prices" ON public.ld_work_type_prices FOR SELECT TO authenticated
USING (NOT public.ld_is_rider_only(auth.uid()) AND (
  public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'lab_manager')
  OR public.has_role(auth.uid(),'lab_technician') OR public.has_role(auth.uid(),'lab_entry_clerk')));
CREATE POLICY "Managers manage standard prices" ON public.ld_work_type_prices FOR ALL TO authenticated
USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'lab_manager'))
WITH CHECK (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'lab_manager'));

CREATE OR REPLACE FUNCTION public.validate_ld_work_type_price()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.effective_to IS NOT NULL AND NEW.effective_to < NEW.effective_from THEN
    RAISE EXCEPTION 'Effective To must be on or after Effective From';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER validate_ld_work_type_price_trg BEFORE INSERT OR UPDATE ON public.ld_work_type_prices
FOR EACH ROW EXECUTE FUNCTION public.validate_ld_work_type_price();
CREATE TRIGGER ld_work_type_prices_touch BEFORE UPDATE ON public.ld_work_type_prices
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.ld_work_type_prices (work_type_id, base_price, allocation_price, effective_from)
SELECT id, COALESCE(base_price,0), allocation_price, DATE '2020-01-01' FROM public.ld_work_types;