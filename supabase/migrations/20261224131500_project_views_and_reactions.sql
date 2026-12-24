ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS views integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.project_views (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);

ALTER TABLE public.project_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.project_views FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.record_project_view(p_project_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inserted_rows integer;
  view_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in required to record a project view';
  END IF;

  INSERT INTO public.project_views (project_id, user_id)
  VALUES (p_project_id, auth.uid())
  ON CONFLICT (project_id, user_id) DO NOTHING;
  GET DIAGNOSTICS inserted_rows = ROW_COUNT;

  IF inserted_rows > 0 THEN
    UPDATE public.projects
    SET views = views + 1
    WHERE id = p_project_id;
  END IF;

  SELECT views INTO view_count
  FROM public.projects
  WHERE id = p_project_id;

  IF view_count IS NULL THEN
    RAISE EXCEPTION 'Project not found';
  END IF;

  RETURN view_count;
END;
$$;

REVOKE ALL ON FUNCTION public.record_project_view(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_project_view(uuid) TO authenticated;

ALTER TABLE public.project_likes
  ADD COLUMN IF NOT EXISTS reaction text NOT NULL DEFAULT '❤️';

ALTER TABLE public.project_likes
  DROP CONSTRAINT IF EXISTS project_likes_reaction_check;
ALTER TABLE public.project_likes
  ADD CONSTRAINT project_likes_reaction_check
  CHECK (reaction IN ('❤️', '👍', '🎉', '🤣'));

DROP POLICY IF EXISTS "Anyone can add likes" ON public.project_likes;
DROP POLICY IF EXISTS "Anyone can remove likes" ON public.project_likes;

CREATE OR REPLACE FUNCTION public.toggle_project_reaction(
  p_project_id uuid,
  p_visitor_id text,
  p_reaction text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_reaction text;
BEGIN
  IF p_visitor_id IS NULL OR p_visitor_id = '' THEN
    RAISE EXCEPTION 'Visitor identity is required';
  END IF;
  IF p_reaction IS NULL OR p_reaction NOT IN ('❤️', '👍', '🎉', '🤣') THEN
    RAISE EXCEPTION 'Unsupported project reaction';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_project_id::text || ':' || p_visitor_id, 0));

  SELECT reaction INTO current_reaction
  FROM public.project_likes
  WHERE project_id = p_project_id AND visitor_id = p_visitor_id
  FOR UPDATE;

  IF FOUND AND current_reaction = p_reaction THEN
    DELETE FROM public.project_likes
    WHERE project_id = p_project_id AND visitor_id = p_visitor_id;
    UPDATE public.projects SET likes = GREATEST(0, likes - 1) WHERE id = p_project_id;
    RETURN false;
  ELSIF FOUND THEN
    UPDATE public.project_likes
    SET reaction = p_reaction
    WHERE project_id = p_project_id AND visitor_id = p_visitor_id;
    RETURN true;
  END IF;

  INSERT INTO public.project_likes (project_id, visitor_id, reaction)
  VALUES (p_project_id, p_visitor_id, p_reaction);
  UPDATE public.projects SET likes = likes + 1 WHERE id = p_project_id;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.toggle_project_reaction(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.toggle_project_reaction(uuid, text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.toggle_project_like(p_project_id uuid, p_visitor_id text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.toggle_project_reaction(p_project_id, p_visitor_id, '❤️');
$$;
