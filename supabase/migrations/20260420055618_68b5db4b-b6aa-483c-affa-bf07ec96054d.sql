-- Add owner_id to projects (nullable to preserve legacy anonymous uploads)
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS owner_id uuid;

-- Allow project owners to UPDATE and DELETE their own projects
DROP POLICY IF EXISTS "Owners can update their projects" ON public.projects;
CREATE POLICY "Owners can update their projects"
ON public.projects
FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Owners can delete their projects" ON public.projects;
CREATE POLICY "Owners can delete their projects"
ON public.projects
FOR DELETE
TO authenticated
USING (auth.uid() = owner_id);

-- ============================
-- collections
-- ============================
CREATE TABLE IF NOT EXISTS public.collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  thumbnail_url text NOT NULL DEFAULT '/default-thumbnail.png',
  owner_id uuid NOT NULL,
  who_can_add text NOT NULL DEFAULT 'owner' CHECK (who_can_add IN ('owner','everyone')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view collections"
ON public.collections FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can create collections"
ON public.collections FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update their collections"
ON public.collections FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can delete their collections"
ON public.collections FOR DELETE
TO authenticated
USING (auth.uid() = owner_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS collections_touch_updated_at ON public.collections;
CREATE TRIGGER collections_touch_updated_at
BEFORE UPDATE ON public.collections
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============================
-- collection_projects
-- ============================
CREATE TABLE IF NOT EXISTS public.collection_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  added_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (collection_id, project_id)
);

ALTER TABLE public.collection_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view collection projects"
ON public.collection_projects FOR SELECT
USING (true);

-- Insert: must be signed-in. Owner of collection always can; others only if who_can_add='everyone'
CREATE POLICY "Add projects per collection rules"
ON public.collection_projects FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = added_by
  AND EXISTS (
    SELECT 1 FROM public.collections c
    WHERE c.id = collection_id
      AND (
        c.owner_id = auth.uid()
        OR c.who_can_add = 'everyone'
      )
  )
);

-- Delete: collection owner OR the user who added the entry
CREATE POLICY "Remove projects (owner or adder)"
ON public.collection_projects FOR DELETE
TO authenticated
USING (
  added_by = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.collections c
    WHERE c.id = collection_id AND c.owner_id = auth.uid()
  )
);

-- Storage policies for collection thumbnails (reuse project-thumbnails bucket)
-- (no extra policies needed; bucket is already public)

CREATE INDEX IF NOT EXISTS idx_collection_projects_collection ON public.collection_projects(collection_id);
CREATE INDEX IF NOT EXISTS idx_collection_projects_project ON public.collection_projects(project_id);
CREATE INDEX IF NOT EXISTS idx_projects_owner ON public.projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_collections_owner ON public.collections(owner_id);