CREATE TABLE public.scratch_identities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  scratch_username text NOT NULL,
  normalized_username text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT scratch_username_length CHECK (char_length(scratch_username) BETWEEN 1 AND 80),
  CONSTRAINT normalized_scratch_username_format CHECK (normalized_username = lower(scratch_username))
);

GRANT ALL ON public.scratch_identities TO service_role;

ALTER TABLE public.scratch_identities ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.scratch_identities IS 'Private verified Scratch identities used only by the Scratch Auth edge function.';