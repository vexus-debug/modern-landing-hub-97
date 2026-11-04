ALTER TABLE public.ld_cases
  ADD COLUMN IF NOT EXISTS production_stage text NOT NULL DEFAULT 'received',
  ADD COLUMN IF NOT EXISTS stage_before_hold text,
  ADD COLUMN IF NOT EXISTS hold_reason text,
  ADD COLUMN IF NOT EXISTS hold_notes text,
  ADD COLUMN IF NOT EXISTS held_at timestamptz,
  ADD COLUMN IF NOT EXISTS teeth jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS shade_map jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS material text,
  ADD COLUMN IF NOT EXISTS doctor_name text,
  ADD COLUMN IF NOT EXISTS remake_fault text,
  ADD COLUMN IF NOT EXISTS remake_notes text,
  ADD COLUMN IF NOT EXISTS material_lots text[] NOT NULL DEFAULT '{}';

UPDATE public.ld_cases SET production_stage = CASE status
  WHEN 'delivered' THEN 'delivered'
  WHEN 'ready' THEN 'ready_to_ship'
  WHEN 'in-progress' THEN 'design'
  ELSE 'received' END
WHERE production_stage = 'received';

CREATE INDEX IF NOT EXISTS ld_cases_production_stage_idx ON public.ld_cases (production_stage);
CREATE INDEX IF NOT EXISTS ld_cases_material_lots_idx ON public.ld_cases USING gin (material_lots);