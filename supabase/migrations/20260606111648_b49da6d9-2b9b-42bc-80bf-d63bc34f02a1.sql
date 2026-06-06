-- Files are stored under a path beginning with the project id: "<project_id>/<filename>"
-- Restrict UPDATE and DELETE on storage objects to the owner of the matching project.

CREATE POLICY "Project owners can update their project files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id IN ('project-files', 'project-thumbnails')
  AND EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id::text = (storage.foldername(storage.objects.name))[1]
      AND p.owner_id = auth.uid()
  )
)
WITH CHECK (
  bucket_id IN ('project-files', 'project-thumbnails')
  AND EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id::text = (storage.foldername(storage.objects.name))[1]
      AND p.owner_id = auth.uid()
  )
);

CREATE POLICY "Project owners can delete their project files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id IN ('project-files', 'project-thumbnails')
  AND EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id::text = (storage.foldername(storage.objects.name))[1]
      AND p.owner_id = auth.uid()
  )
);