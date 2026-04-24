import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Globe, Lock, UserPlus, UserCheck, Pencil, Loader2 } from "lucide-react";
import Header from "@/components/Header";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  DEFAULT_AVATAR,
  Profile as ProfileType,
  followUser,
  getFollowCounts,
  getProfileByUsername,
  isFollowing,
  unfollowUser,
  updateMyProfile,
  uploadAvatar,
} from "@/lib/profiles";
import type { Project } from "@/lib/projects";
import type { Collection } from "@/lib/collections";
import { toast } from "sonner";

type Tab = "studios" | "projects" | "about";

const ProfilePage = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profile, setProfile] = useState<ProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState<Tab>("projects");

  const [projects, setProjects] = useState<Project[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [iFollow, setIFollow] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);

  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);

  const isMe = !!user && !!profile && user.id === profile.user_id;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setNotFound(false);
      if (!username) return;

      const p = await getProfileByUsername(username);
      if (cancelled) return;

      if (!p) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setProfile(p);
      setBio(p.bio ?? "");

      const [{ data: projs }, { data: cols }, counts, follows] = await Promise.all([
        supabase
          .from("projects")
          .select("*")
          .eq("owner_id", p.user_id)
          .order("created_at", { ascending: false }),
        supabase
          .from("collections")
          .select("*, collection_projects(count)")
          .eq("owner_id", p.user_id)
          .order("created_at", { ascending: false }),
        getFollowCounts(p.user_id),
        user ? isFollowing(p.user_id) : Promise.resolve(false),
      ]);

      if (cancelled) return;

      setProjects(
        (projs || []).map((x: any) => ({
          id: x.id,
          name: x.name,
          description: x.description ?? "",
          extensions: x.extensions ?? "",
          thumbnail_url: x.thumbnail_url,
          likes: x.likes,
          likedByUser: false,
          created_at: x.created_at,
          sb3_url: x.sb3_url ?? "",
          sb3_filename: x.sb3_filename ?? "",
          owner_id: x.owner_id ?? null,
        }))
      );

      setCollections(
        (cols || []).map((c: any) => ({
          ...c,
          project_count: c.collection_projects?.[0]?.count ?? 0,
        }))
      );

      setFollowers(counts.followers);
      setFollowing(counts.following);
      setIFollow(follows);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [username, user]);

  const toggleFollow = async () => {
    if (!user) {
      navigate("/auth");
      return;
    }
    if (!profile) return;

    setFollowBusy(true);
    try {
      if (iFollow) {
        await unfollowUser(profile.user_id);
        setIFollow(false);
        setFollowers((n) => Math.max(0, n - 1));
      } else {
        await followUser(profile.user_id);
        setIFollow(true);
        setFollowers((n) => n + 1);
      }
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    } finally {
      setFollowBusy(false);
    }
  };

  const onAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || !profile) return;

    setAvatarUploading(true);
    try {
      const url = await uploadAvatar(f);
      await updateMyProfile({ avatar_url: url });
      setProfile({ ...profile, avatar_url: url });
      toast.success("Avatar updated");
    } catch (err: any) {
      toast.error(err.message ?? "Upload failed");
    } finally {
      setAvatarUploading(false);
    }
  };

  const saveProfile = async () => {
    if (!profile) return;
    try {
      await updateMyProfile({ bio: bio.trim() });
      setProfile({ ...profile, bio: bio.trim() });
      setEditing(false);
      toast.success("Profile saved");
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    }
  };

  const openProject = (p: Project) => {
    window.open(
      `https://studio.cattymod.app/?projectsb3=${encodeURIComponent(p.sb3_url)}`,
      "_blank"
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container max-w-5xl mx-auto px-4 py-10">
          <p className="text-muted-foreground text-center">Loading profile...</p>
        </main>
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container max-w-5xl mx-auto px-4 py-20 text-center">
          <h2 className="font-heading font-extrabold text-2xl text-foreground">User not found</h2>
          <p className="text-muted-foreground mt-2">
            No one with that username here yet.
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-5xl mx-auto px-4 py-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-5 items-start bg-card border border-border rounded-xl p-5">
          <div className="relative">
            <img
              src={profile.avatar_url || DEFAULT_AVATAR}
              className="w-24 h-24 rounded-full"
            />
            {isMe && (
              <label className="absolute bottom-0 right-0 cursor-pointer">
                {avatarUploading ? <Loader2 size={14} /> : <Pencil size={14} />}
                <input type="file" className="hidden" onChange={onAvatar} />
              </label>
            )}
          </div>

          <div className="flex-1">
            <h1 className="text-2xl font-bold">@{profile.username}</h1>

            {!editing ? (
              <p className="mt-2">{profile.bio || "No description yet."}</p>
            ) : (
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full mt-2 border p-2 rounded"
              />
            )}
          </div>

          {isMe && (
            !editing ? (
              <button onClick={() => setEditing(true)}>Edit Profile</button>
            ) : (
              <>
                <button onClick={saveProfile}>Save</button>
                <button onClick={() => setEditing(false)}>Cancel</button>
              </>
            )
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mt-6">
          <button onClick={() => setTab("projects")}>Projects</button>
          <button onClick={() => setTab("studios")}>My Studios</button>
          <button onClick={() => setTab("about")}>About</button>
        </div>

        {/* Projects */}
        {tab === "projects" && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            {projects.map((p) => (
              <div key={p.id} onClick={() => openProject(p)} className="cursor-pointer">
                <img src={p.thumbnail_url} />
                <p>{p.name}</p>
              </div>
            ))}
          </div>
        )}

        {/* Studios */}
        {tab === "studios" && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            {collections.map((c) => (
              <Link key={c.id} to={`/collections/${c.id}`}>
                <img src={c.thumbnail_url} />
                <p>{c.name}</p>
              </Link>
            ))}
          </div>
        )}

        {/* About */}
        {tab === "about" && (
          <div className="mt-4">
            <p>{profile.bio}</p>
          </div>
        )}

      </main>
    </div>
  );
};

export default ProfilePage;
