
-- Add user_id column to projects (nullable so existing projects still work)
ALTER TABLE public.projects ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Create index for faster lookups
CREATE INDEX idx_projects_user_id ON public.projects(user_id);
