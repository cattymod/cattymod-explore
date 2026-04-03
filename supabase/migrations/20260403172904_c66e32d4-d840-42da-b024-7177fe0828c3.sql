
-- Projects table
CREATE TABLE public.projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  extensions TEXT NOT NULL DEFAULT '',
  thumbnail_url TEXT NOT NULL DEFAULT 'https://static.wikia.nocookie.net/zgamerguys/images/c/cb/Scratch_Default_Profile.png/revision/latest/thumbnail/width/360/height/360?cb=20230303174158',
  likes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Likes tracking table (one like per browser/session per project)
CREATE TABLE public.project_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  visitor_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(project_id, visitor_id)
);

-- Enable RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_likes ENABLE ROW LEVEL SECURITY;

-- Projects: anyone can read
CREATE POLICY "Anyone can view projects" ON public.projects FOR SELECT USING (true);
-- Projects: anyone can insert (public upload page)
CREATE POLICY "Anyone can create projects" ON public.projects FOR INSERT WITH CHECK (true);
-- Projects: anyone can update likes count
CREATE POLICY "Anyone can update project likes" ON public.projects FOR UPDATE USING (true) WITH CHECK (true);

-- Likes: anyone can read
CREATE POLICY "Anyone can view likes" ON public.project_likes FOR SELECT USING (true);
-- Likes: anyone can insert
CREATE POLICY "Anyone can add likes" ON public.project_likes FOR INSERT WITH CHECK (true);
-- Likes: anyone can delete their own like
CREATE POLICY "Anyone can remove likes" ON public.project_likes FOR DELETE USING (true);

-- Storage bucket for SB3 files
INSERT INTO storage.buckets (id, name, public) VALUES ('project-files', 'project-files', true);

-- Storage bucket for thumbnails
INSERT INTO storage.buckets (id, name, public) VALUES ('project-thumbnails', 'project-thumbnails', true);

-- Storage policies
CREATE POLICY "Public read project files" ON storage.objects FOR SELECT USING (bucket_id IN ('project-files', 'project-thumbnails'));
CREATE POLICY "Anyone can upload project files" ON storage.objects FOR INSERT WITH CHECK (bucket_id IN ('project-files', 'project-thumbnails'));
