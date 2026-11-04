ALTER FUNCTION public.adjust_stock(uuid,numeric,text,text,uuid) SECURITY INVOKER;
ALTER FUNCTION public.receive_purchase_order(uuid,jsonb) SECURITY INVOKER;
ALTER FUNCTION public.deduct_recipe_materials(text,uuid) SECURITY INVOKER;
ALTER FUNCTION public.can_manage_stock() SECURITY INVOKER;