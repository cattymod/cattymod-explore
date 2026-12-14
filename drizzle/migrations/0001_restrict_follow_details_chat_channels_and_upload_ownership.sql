DROP POLICY "Anyone can view follows" ON public.follows;
CREATE POLICY "Users read their own follows" ON public.follows FOR SELECT TO authenticated USING (follower_id = (select auth.uid()));

CREATE FUNCTION public.get_follow_counts(p_user_id uuid)
RETURNS TABLE (followers bigint, following bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    (SELECT count(*) FROM public.follows WHERE following_id = p_user_id),
    (SELECT count(*) FROM public.follows WHERE follower_id = p_user_id);
$$;
REVOKE ALL ON FUNCTION public.get_follow_counts(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_follow_counts(uuid) TO anon, authenticated, service_role;

ALTER POLICY "Members read chat" ON public.chat_messages TO authenticated USING ((select auth.uid()) IS NOT NULL AND channel IN ('help', 'general'));

ALTER POLICY "Authenticated users can upload project files" ON storage.objects TO authenticated WITH CHECK (bucket_id IN ('project-files', 'project-thumbnails') AND owner_id = (select auth.uid()::text));