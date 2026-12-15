ALTER POLICY "Anyone can view collection projects" ON public.collection_projects TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM public.collections c WHERE c.id = collection_projects.collection_id)
  AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = collection_projects.project_id)
);
COMMENT ON POLICY "Anyone can view collection projects" ON public.collection_projects IS 'Membership is readable only when both parent collection and project are visible under their row-level access rules.';