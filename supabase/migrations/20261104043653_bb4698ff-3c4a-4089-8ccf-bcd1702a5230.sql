ALTER TABLE public.ld_pickup_schedules
  ADD COLUMN IF NOT EXISTS receiver_name text,
  ADD COLUMN IF NOT EXISTS receiver_phone text,
  ADD COLUMN IF NOT EXISTS receiver_signature_url text,
  ADD COLUMN IF NOT EXISTS delivery_note text;