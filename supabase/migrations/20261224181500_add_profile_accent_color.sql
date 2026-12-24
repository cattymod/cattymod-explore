ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS accent_color boolean NOT NULL DEFAULT false;
