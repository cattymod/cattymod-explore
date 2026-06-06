
-- 1. Projects: remove overly-permissive public UPDATE and INSERT policies
DROP POLICY IF EXISTS "Anyone can update project likes" ON public.projects;
DROP POLICY IF EXISTS "Anyone can create projects" ON public.projects;

CREATE POLICY "Authenticated users can create projects"
ON public.projects FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = owner_id);

-- 2. Likes: remove permissive direct INSERT/DELETE, route through a guarded function
DROP POLICY IF EXISTS "Anyone can add likes" ON public.project_likes;
DROP POLICY IF EXISTS "Anyone can remove likes" ON public.project_likes;

-- Replace separate increment/decrement RPCs with a single atomic toggle
DROP FUNCTION IF EXISTS public.increment_likes(uuid);
DROP FUNCTION IF EXISTS public.decrement_likes(uuid);

CREATE OR REPLACE FUNCTION public.toggle_project_like(p_project_id uuid, p_visitor_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_like_id uuid;
BEGIN
  IF p_visitor_id IS NULL OR length(p_visitor_id) < 8 OR length(p_visitor_id) > 64 THEN
    RAISE EXCEPTION 'Invalid visitor id';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.projects WHERE id = p_project_id) THEN
    RAISE EXCEPTION 'Project not found';
  END IF;

  SELECT id INTO v_like_id
  FROM public.project_likes
  WHERE project_id = p_project_id AND visitor_id = p_visitor_id;

  IF v_like_id IS NOT NULL THEN
    DELETE FROM public.project_likes WHERE id = v_like_id;
    UPDATE public.projects SET likes = GREATEST(0, likes - 1) WHERE id = p_project_id;
    RETURN false;
  ELSE
    INSERT INTO public.project_likes (project_id, visitor_id) VALUES (p_project_id, p_visitor_id);
    UPDATE public.projects SET likes = likes + 1 WHERE id = p_project_id;
    RETURN true;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.toggle_project_like(uuid, text) TO anon, authenticated;

-- 3. Lock down internal trigger/helper functions from direct API execution
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.validate_username() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.touch_updated_at() FROM anon, authenticated, public;

-- 4. Storage: restrict uploads to authenticated users
DROP POLICY IF EXISTS "Anyone can upload project files" ON storage.objects;

CREATE POLICY "Authenticated users can upload project files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = ANY (ARRAY['project-files'::text, 'project-thumbnails'::text]));
