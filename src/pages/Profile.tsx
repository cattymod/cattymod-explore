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

  // edit state
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState("");
  const [displayName, setDisplayName] = useState("");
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
      setDisplayName(p.display_name ?? "");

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
      await updateMyProfile({ bio: bio.trim(), display_name: displayName.trim() });
      setProfile({ ...profile, bio: bio.trim(), display_name: displayName.trim() });
      setEditing(false);
      toast.success("Profile saved");
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    }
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
        {/* Profile header */}
        <div className="flex flex-col sm:flex-row gap-5 items-start bg-card border border-border rounded-xl p-5">
          <div className="relative">
            <img
              src={profile.avatar_url || DEFAULT_AVATAR}
              alt={profile.username ?? "avatar"}
              className="w-24 h-24 rounded-full object-cover border-2 border-border"
            />
            {isMe && (
              <label className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground rounded-full p-1.5 cursor-pointer hover:opacity-90">
                {avatarUploading ? <Loader2 size={14} className="animate-spin" /> : <Pencil size={14} />}
                <input type="file" accept="image/*" className="hidden" onChange={onAvatar} />
              </label>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading font-extrabold text-2xl text-foreground">
                @{profile.username}
              </h1>
              {profile.display_name && (
                <span className="text-muted-foreground text-sm">
                  {profile.display_name}
                </span>
              )}
            </div>
            <div className="flex gap-4 mt-1.5 text-sm text-muted-foreground">
              <span>
                <strong className="text-foreground">{followers}</strong> followers
              </span>
              <span>
                <strong className="text-foreground">{following}</strong> following
              </span>
            </div>
            {!editing ? (
              <p className="text-sm text-foreground/80 mt-3 whitespace-pre-wrap">
                {profile.bio || (
                  <span className="text-muted-foreground italic">No description yet.</span>
                )}
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                <input
                  className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Display name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={50}
                />
                <textarea
                  className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground text-sm h-24 resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Tell people about yourself..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={500}
                />
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2 shrink-0">
            {isMe ? (
              !editing ? (
                <button
                  onClick={() => setEditing(true)}
                  className="px-4 py-2 rounded-lg border border-input text-foreground text-sm font-semibold hover:bg-secondary"
                >
                  Edit Profile
                </button>
              ) : (
                <>
                  <button
                    onClick={saveProfile}
                    className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setEditing(false);
                      setBio(profile.bio ?? "");
                      setDisplayName(profile.display_name ?? "");
                    }}
                    className="px-4 py-2 rounded-lg border border-input text-foreground text-sm font-semibold"
                  >
                    Cancel
                  </button>
                </>
              )
            ) : (
              <button
                onClick={toggleFollow}
                disabled={followBusy}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50 ${
                  iFollow
                    ? "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                    : "bg-primary text-primary-foreground hover:opacity-90"
                }`}
              >
                {iFollow ? <UserCheck size={16} /> : <UserPlus size={16} />}
                {iFollow ? "Following" : "Follow"}
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-6 border-b border-border">
          {(
            [
              ["projects", "Projects"],
              ["studios", "My Studios"],
              ["about", "About"],
            ] as [Tab, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                tab === k
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-5">
          {tab === "projects" && (
            projects.length === 0 ? (
              <p className="text-muted-foreground text-center py-12">No projects yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg overflow-hidden bg-card border border-border"
                  >
                    <div className="aspect-square overflow-hidden">
                      <img
                        src={p.thumbnail_url}
                        alt={p.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-3">
                      <h3 className="font-heading font-bold text-sm truncate text-card-foreground">
                        {p.name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">{p.likes} ❤</p>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === "studios" && (
            collections.length === 0 ? (
              <p className="text-muted-foreground text-center py-12">No studios yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {collections.map((c) => (
                  <Link
                    key={c.id}
                    to={`/collections/${c.id}`}
                    className="group rounded-lg overflow-hidden bg-card border border-border hover:shadow-md transition-shadow"
                  >
                    <div className="aspect-square overflow-hidden">
                      <img
                        src={c.thumbnail_url}
                        alt={c.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-3">
                      <h3 className="font-heading font-bold text-sm truncate text-card-foreground">
                        {c.name}
                      </h3>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="text-xs text-muted-foreground">
                          {c.project_count ?? 0} projects
                        </span>
                        {c.who_can_add === "everyone" ? (
                          <Globe size={12} className="text-muted-foreground" />
                        ) : (
                          <Lock size={12} className="text-muted-foreground" />
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )
          )}

          {tab === "about" && (
            <div className="bg-card border border-border rounded-xl p-5">
              <h3 className="font-heading font-bold text-foreground mb-2">About</h3>
              <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                {profile.bio || (
                  <span className="text-muted-foreground italic">
                    This user hasn't written a description yet.
                  </span>
                )}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ProfilePage;
