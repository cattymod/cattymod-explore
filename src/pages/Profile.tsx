import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { User, Pencil } from "lucide-react";
import Header from "@/components/Header";
import ProjectCard from "@/components/ProjectCard";
import { getProfile, getProjectsByUser, updateProfile, toggleLike, type Project, type Profile } from "@/lib/projects";
import { useAuth } from "@/hooks/useAuth";

const ProfilePage = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [saving, setSaving] = useState(false);

  const isOwner = user?.id === userId;

  const loadData = useCallback(async () => {
    if (!userId) return;
    const [p, projs] = await Promise.all([
      getProfile(userId),
      getProjectsByUser(userId),
    ]);
    setProfile(p);
    setProjects(projs);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    await updateProfile(userId, { display_name: editName.trim(), bio: editBio.trim() });
    await loadData();
    setEditing(false);
    setSaving(false);
  };

  const handleToggleLike = useCallback(async (id: string) => {
    await toggleLike(id);
    await loadData();
  }, [loadData]);

  const inputClass =
    "w-full px-3 py-2 rounded-lg bg-card border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm";

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container max-w-5xl mx-auto px-4 py-12 text-center">
          <p className="text-muted-foreground">Loading profile...</p>
        </main>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container max-w-5xl mx-auto px-4 py-12 text-center">
          <p className="text-muted-foreground text-lg font-semibold">Profile not found.</p>
          <Link to="/" className="text-primary text-sm mt-2 inline-block hover:underline">Back to home</Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-5xl mx-auto px-4 py-8">
        {/* Profile Header */}
        <div className="flex items-start gap-4 mb-8 p-6 bg-card rounded-xl border border-border">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
            ) : (
              <User size={28} className="text-muted-foreground" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            {editing ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground mb-1 block">Display Name</label>
                  <input className={inputClass} value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Your name" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground mb-1 block">Bio</label>
                  <textarea className={inputClass + " resize-none h-16"} value={editBio} onChange={(e) => setEditBio(e.target.value)} placeholder="Tell us about yourself" />
                </div>
                <div className="flex gap-2">
                  <button onClick={handleSave} disabled={saving} className="px-4 py-1.5 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50">
                    {saving ? "Saving..." : "Save"}
                  </button>
                  <button onClick={() => setEditing(false)} className="px-4 py-1.5 rounded-md border border-input text-sm font-semibold hover:bg-secondary">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <h2 className="font-heading font-extrabold text-xl text-foreground truncate">
                    {profile.display_name || "Anonymous"}
                  </h2>
                  {isOwner && (
                    <button
                      onClick={() => {
                        setEditName(profile.display_name || "");
                        setEditBio(profile.bio || "");
                        setEditing(true);
                      }}
                      className="text-muted-foreground hover:text-primary transition-colors"
                      aria-label="Edit profile"
                    >
                      <Pencil size={16} />
                    </button>
                  )}
                </div>
                {profile.bio && <p className="text-sm text-muted-foreground mt-1">{profile.bio}</p>}
                <p className="text-xs text-muted-foreground mt-2">{projects.length} project{projects.length !== 1 ? "s" : ""}</p>
              </>
            )}
          </div>
        </div>

        {/* Projects */}
        <h3 className="font-heading font-bold text-lg text-foreground mb-4">Projects</h3>
        {projects.length === 0 ? (
          <p className="text-muted-foreground text-sm">No projects yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} onToggleLike={handleToggleLike} onProjectUpdated={loadData} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default ProfilePage;
