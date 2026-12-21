ALTER TABLE public.projects ADD COLUMN width integer NOT NULL DEFAULT 640 CHECK (width BETWEEN 1 AND 8192), ADD COLUMN height integer NOT NULL DEFAULT 480 CHECK (height BETWEEN 1 AND 8192);
ALTER TABLE public.profiles ADD COLUMN theme text NOT NULL DEFAULT 'light' CHECK (theme IN ('light','dark'));
CREATE OR REPLACE FUNCTION public.handle_deleted_community_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN
DELETE FROM public.collection_projects WHERE added_by = OLD.id;
DELETE FROM public.comments WHERE user_id = OLD.id;
DELETE FROM public.chat_messages WHERE user_id = OLD.id;
DELETE FROM public.community_posts WHERE user_id = OLD.id;
DELETE FROM public.collections WHERE owner_id = OLD.id;
DELETE FROM public.projects WHERE owner_id = OLD.id OR user_id = OLD.id;
DELETE FROM public.follows WHERE follower_id = OLD.id OR following_id = OLD.id;
DELETE FROM public.scratch_identities WHERE user_id = OLD.id;
RETURN OLD;
END; $$;
REVOKE EXECUTE ON FUNCTION public.handle_deleted_community_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_community_user_deleted BEFORE DELETE ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_deleted_community_user();