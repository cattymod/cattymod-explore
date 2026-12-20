GRANT INSERT ON public.projects TO anon;

CREATE POLICY "Guests can create ownerless projects"
ON public.projects
FOR INSERT
TO anon
WITH CHECK (owner_id IS NULL);

CREATE POLICY "Guests can upload project files"
ON storage.objects
FOR INSERT
TO anon
WITH CHECK (
  bucket_id IN ('project-files', 'project-thumbnails')
  AND owner_id IS NULL
);