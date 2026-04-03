
ALTER TABLE public.projects ADD COLUMN sb3_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN sb3_filename TEXT NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.increment_likes(p_id UUID)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE projects SET likes = likes + 1 WHERE id = p_id;
$$;

CREATE OR REPLACE FUNCTION public.decrement_likes(p_id UUID)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE projects SET likes = GREATEST(0, likes - 1) WHERE id = p_id;
$$;
