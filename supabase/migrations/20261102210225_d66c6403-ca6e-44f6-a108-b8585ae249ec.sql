ALTER TABLE public.ld_clients
  ADD COLUMN IF NOT EXISTS dso_name text,
  ADD COLUMN IF NOT EXISTS parent_client_id uuid REFERENCES public.ld_clients(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS scanner_ids jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS payment_terms_days integer NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS credit_limit numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS credit_hold boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS doctors jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE INDEX IF NOT EXISTS ld_clients_parent_idx ON public.ld_clients(parent_client_id);
ALTER TABLE public.ld_equipment
  ADD COLUMN IF NOT EXISTS machine_type text NOT NULL DEFAULT 'other',
  ADD COLUMN IF NOT EXISTS calibration_interval_days integer,
  ADD COLUMN IF NOT EXISTS last_calibrated date;