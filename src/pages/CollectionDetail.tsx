import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2, Settings, ArrowLeft, X, Globe, Lock, ExternalLink } from "lucide-react";
import Header from "@/components/Header";
import { useAuth } from "@/hooks/useAuth";
import {
  Collection,
  addProjectsToCollection,
  deleteCollection,
  getCollection,
  getCollectionProjects,
  removeProjectFromCollection,
  updateCollection,
} from "@/lib/collections";
import { getProjects, type Project } from "@/lib/projects";
import { toast } from "sonner";

const CollectionDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");

  // settings state
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editWho, setEditWho] = useState<"owner" | "everyone">("owner");
  const [editThumb, setEditThumb] = useState<File | null>(null);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    const [c, ps] = await Promise.all([getCollection(id), getCollectionProjects(id)]);
    setCollection(c);
    setProjects(ps);
    if (c) {
      setEditName(c.name);
      setEditDesc(c.description);
      setEditWho(c.who_can_add);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [id]);

  const isOwner = !!user && !!collection && user.id === collection.owner_id;
  const canAdd =
    !!user && !!collection && (isOwner || collection.who_can_add === "everyone");

  const openAdd = async () => {
    setShowAdd(true);
    setSelected(new Set());
    if (allProjects.length === 0) {
      const all = await getProjects();
      setAllProjects(all);
    }
  };

  const filteredAvailable = useMemo(() => {
    const inCol = new Set(projects.map((p) => p.id));
    return allProjects
      .filter((p) => !inCol.has(p.id))
      .filter(
        (p) =>
          !search.trim() ||
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.description.toLowerCase().includes(search.toLowerCase())
      );
  }, [allProjects, projects, search]);

  const toggleSelect = (pid: string) => {
    const s = new Set(selected);
    s.has(pid) ? s.delete(pid) : s.add(pid);
    setSelected(s);
  };

  const confirmAdd = async () => {
    if (!id || selected.size === 0) return;
    try {
      await addProjectsToCollection(id, Array.from(selected));
      toast.success(`Added ${selected.size} project${selected.size > 1 ? "s" : ""}`);
      setShowAdd(false);
      await load();
    } catch (e: any) {
      toast.error(e.message || "Failed to add");
    }
  };

  const removeProject = async (pid: string) => {
    if (!id) return;
    try {
      await removeProjectFromCollection(id, pid);
      toast.success("Removed");
      await load();
    } catch (e: any) {
      toast.error(e.message || "Failed");
    }
  };

  const saveSettings = async () => {
    if (!id) return;
    try {
      await updateCollection(id, {
        name: editName.trim(),
        description: editDesc.trim(),
        who_can_add: editWho,
        thumbnailFile: editThumb,
      });
      toast.success("Saved");
      setShowSettings(false);
      setEditThumb(null);
      await load();
    } catch (e: any) {
      toast.error(e.message || "Failed");
    }
  };

  const removeCollection = async () => {
    if (!id || !confirm("Delete this collection? This cannot be undone.")) return;
    try {
      await deleteCollection(id);
      toast.success("Collection deleted");
      navigate("/collections");
    } catch (e: any) {
      toast.error(e.message || "Failed");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <p className="text-center py-20 text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container max-w-5xl mx-auto px-4 py-10 text-center">
          <p className="text-muted-foreground">Collection not found.</p>
          <Link to="/collections" className="text-primary font-semibold hover:underline">
            Back to Collections
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-5xl mx-auto px-4 py-6">
        <Link
          to="/collections"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary mb-4"
        >
          <ArrowLeft size={14} /> Collections
        </Link>

        <div className="flex flex-col sm:flex-row gap-5 mb-6">
          <img
            src={collection.thumbnail_url}
            alt={collection.name}
            className="w-32 h-32 rounded-lg object-cover border border-border"
          />
          <div className="flex-1">
            <h2 className="font-heading font-extrabold text-2xl text-foreground">
              {collection.name}
            </h2>
            {collection.description && (
              <p className="text-sm text-muted-foreground mt-1">{collection.description}</p>
            )}
            <div className="flex items-center gap-3 mt-3">
              <span className="text-xs flex items-center gap-1 text-muted-foreground">
                {collection.who_can_add === "everyone" ? (
                  <>
                    <Globe size={12} /> Anyone signed in can add
                  </>
                ) : (
                  <>
                    <Lock size={12} /> Only owner can add
                  </>
                )}
              </span>
            </div>
            <div className="flex gap-2 mt-4">
              {canAdd && (
                <button
                  onClick={openAdd}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90"
                >
                  <Plus size={14} /> Add Project
                </button>
              )}
              {isOwner && (
                <>
                  <button
                    onClick={() => setShowSettings(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-secondary text-secondary-foreground text-sm font-semibold hover:opacity-90"
                  >
                    <Settings size={14} /> Settings
                  </button>
                  <button
                    onClick={removeCollection}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-destructive text-destructive text-sm font-semibold hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {projects.length === 0 ? (
          <p className="text-muted-foreground text-center py-16">
            No projects in this collection yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {projects.map((p) => (
              <div
                key={p.id}
                className="group rounded-lg overflow-hidden bg-card border border-border relative"
              >
                <div
                  className="aspect-square overflow-hidden cursor-pointer"
                  onClick={() =>
                    window.open(
                      `https://studio.cattymod.app/?project_url=${encodeURIComponent(p.sb3_url)}`,
                      "_blank"
                    )
                  }
                >
                  <img
                    src={p.thumbnail_url}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    loading="lazy"
                  />
                </div>
                <div className="p-3">
                  <h3 className="font-heading font-bold text-sm truncate text-card-foreground">
                    {p.name}
                  </h3>
                  <div className="flex items-center justify-between mt-1.5">
                    <a
                      href={`https://studio.cattymod.app/?project_url=${encodeURIComponent(
                        p.sb3_url
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-primary inline-flex items-center gap-1 hover:underline"
                    >
                      <ExternalLink size={10} /> Open
                    </a>
                    {(isOwner || user) && (
                      <button
                        onClick={() => removeProject(p.id)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove from collection"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add modal */}
        {showAdd && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowAdd(false)}
          >
            <div
              className="bg-card rounded-xl border border-border p-5 max-w-2xl w-full max-h-[80vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-heading font-bold text-lg text-foreground">Add Projects</h3>
                <button onClick={() => setShowAdd(false)} className="text-muted-foreground">
                  <X size={20} />
                </button>
              </div>
              <input
                placeholder="Search projects..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-background border border-input text-sm text-foreground mb-3 focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <div className="overflow-y-auto flex-1 min-h-0 pr-1">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pb-1">
                {filteredAvailable.map((p) => {
                  const sel = selected.has(p.id);
                  return (
                    <button
                      key={p.id}
                      onClick={() => toggleSelect(p.id)}
                      className={`text-left rounded-lg overflow-hidden border-2 transition-all bg-background ${
                        sel ? "border-primary" : "border-border"
                      }`}
                    >
                      <div className="aspect-square overflow-hidden">
                        <img src={p.thumbnail_url} alt={p.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="p-2">
                        <p className="text-xs font-bold text-card-foreground break-words leading-tight line-clamp-2" title={p.name}>{p.name}</p>
                      </div>
                    </button>
                  );
                })}
                </div>
                {filteredAvailable.length === 0 && (
                  <p className="text-sm text-muted-foreground col-span-full text-center py-8">
                    No projects available.
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 rounded-lg border border-input text-foreground text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmAdd}
                  disabled={selected.size === 0}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-bold disabled:opacity-50"
                >
                  Add {selected.size > 0 && `(${selected.size})`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Settings modal */}
        {showSettings && isOwner && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowSettings(false)}
          >
            <div
              className="bg-card rounded-xl border border-border p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-heading font-bold text-xl mb-4 text-foreground">
                Collection Settings
              </h3>
              <div className="space-y-3">
                <input
                  className="w-full px-3 py-2.5 rounded-lg bg-background border border-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Name"
                />
                <textarea
                  className="w-full px-3 py-2.5 rounded-lg bg-background border border-input text-foreground text-sm h-20 resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="Description"
                />
                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">
                    Replace thumbnail
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setEditThumb(e.target.files?.[0] ?? null)}
                    className="text-xs text-muted-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">
                    Who can add projects?
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditWho("owner")}
                      className={`flex-1 py-2 rounded-lg text-sm font-semibold border ${
                        editWho === "owner"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-input text-foreground"
                      }`}
                    >
                      Just Me
                    </button>
                    <button
                      onClick={() => setEditWho("everyone")}
                      className={`flex-1 py-2 rounded-lg text-sm font-semibold border ${
                        editWho === "everyone"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-input text-foreground"
                      }`}
                    >
                      Everyone
                    </button>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setShowSettings(false)}
                    className="flex-1 py-2.5 rounded-lg border border-input text-foreground font-semibold text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveSettings}
                    className="flex-1 py-2.5 rounded-lg bg-primary text-primary-foreground font-bold text-sm"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default CollectionDetail;
