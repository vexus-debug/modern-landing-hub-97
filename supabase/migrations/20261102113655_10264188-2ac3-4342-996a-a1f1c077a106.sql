CREATE OR REPLACE FUNCTION public.can_manage_stock()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'dentist') OR public.has_role(auth.uid(),'receptionist')
      OR public.has_role(auth.uid(),'accountant') OR public.has_role(auth.uid(),'assistant') OR public.has_role(auth.uid(),'hygienist')
$$;

CREATE OR REPLACE FUNCTION public.adjust_stock(_inventory_id uuid, _delta numeric, _change_type text, _reason text DEFAULT NULL, _patient_id uuid DEFAULT NULL)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE prev numeric; nxt numeric;
BEGIN
  IF NOT public.can_manage_stock() THEN RAISE EXCEPTION 'Not allowed to change stock'; END IF;
  SELECT quantity INTO prev FROM public.inventory WHERE id = _inventory_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Stock item not found'; END IF;
  nxt := GREATEST(prev + _delta, 0);
  UPDATE public.inventory SET quantity = nxt,
    last_restocked = CASE WHEN _delta > 0 THEN current_date ELSE last_restocked END
  WHERE id = _inventory_id;
  INSERT INTO public.inventory_logs (inventory_id, change_type, quantity_change, previous_quantity, new_quantity, reason, patient_id, created_by)
  VALUES (_inventory_id, _change_type, nxt - prev, prev, nxt, _reason, _patient_id, auth.uid());
  RETURN nxt;
END $$;

CREATE OR REPLACE FUNCTION public.receive_purchase_order(_po_id uuid, _received jsonb DEFAULT '{}'::jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE po RECORD; it jsonb; q numeric;
BEGIN
  IF NOT public.can_manage_stock() THEN RAISE EXCEPTION 'Not allowed to receive orders'; END IF;
  SELECT * INTO po FROM public.purchase_orders WHERE id = _po_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Purchase order not found'; END IF;
  IF po.status = 'received' THEN RAISE EXCEPTION 'This order was already received'; END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(po.items) LOOP
    q := COALESCE((_received ->> (it->>'inventory_id'))::numeric, (it->>'qty')::numeric, 0);
    IF q > 0 THEN
      PERFORM public.adjust_stock((it->>'inventory_id')::uuid, q, 'restock', 'Received ' || po.po_number, NULL);
    END IF;
  END LOOP;
  UPDATE public.purchase_orders SET status = 'received', received_date = current_date WHERE id = _po_id;
END $$;

CREATE OR REPLACE FUNCTION public.deduct_recipe_materials(_treatment_name text, _patient_id uuid DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r RECORD; n integer := 0;
BEGIN
  IF NOT public.can_manage_stock() THEN RAISE EXCEPTION 'Not allowed to change stock'; END IF;
  FOR r IN SELECT inventory_id, SUM(quantity_required) q FROM public.treatment_material_recipes
           WHERE treatment_name = _treatment_name GROUP BY inventory_id ORDER BY inventory_id LOOP
    PERFORM public.adjust_stock(r.inventory_id, -r.q, 'use', 'Clinical Procedure: ' || _treatment_name, _patient_id);
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;

REVOKE EXECUTE ON FUNCTION public.adjust_stock(uuid,numeric,text,text,uuid), public.receive_purchase_order(uuid,jsonb), public.deduct_recipe_materials(text,uuid), public.can_manage_stock() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.adjust_stock(uuid,numeric,text,text,uuid), public.receive_purchase_order(uuid,jsonb), public.deduct_recipe_materials(text,uuid), public.can_manage_stock() TO authenticated, service_role;