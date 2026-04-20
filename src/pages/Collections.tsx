import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Lock, Globe } from "lucide-react";
import Header from "@/components/Header";
import { useAuth } from "@/hooks/useAuth";
import {
  Collection,
  createCollection,
  getCollections,
} from "@/lib/collections";
import { toast } from "sonner";

const Collections = () => {
  const { user } = useAuth();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [thumb, setThumb] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState<string | null>(null);
  const [whoCanAdd, setWhoCanAdd] = useState<"owner" | "everyone">("owner");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    const c = await getCollections();
    setCollections(c);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const onThumb = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setThumb(f);
    const r = new FileReader();
    r.onload = () => setThumbPreview(r.result as string);
    r.readAsDataURL(f);
  };

  const submit = async () => {
    if (!name.trim()) return toast.error("Name required");
    setBusy(true);
    try {
      await createCollection({
        name: name.trim(),
        description: description.trim(),
        thumbnailFile: thumb,
        who_can_add: whoCanAdd,
      });
      toast.success("Collection created");
      setShowCreate(false);
      setName("");
      setDescription("");
      setThumb(null);
      setThumbPreview(null);
      setWhoCanAdd("owner");
      await load();
    } catch (e: any) {
      toast.error(e.message || "Failed to create");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-heading font-extrabold text-2xl text-foreground">Collections</h2>
          {user ? (
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90"
            >
              <Plus size={16} /> New Collection
            </button>
          ) : (
            <Link
              to="/auth"
              className="text-sm font-semibold text-primary hover:underline"
            >
              Sign in to create
            </Link>
          )}
        </div>

        {loading ? (
          <p className="text-muted-foreground text-center py-20">Loading...</p>
        ) : collections.length === 0 ? (
          <p className="text-muted-foreground text-center py-20">No collections yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {collections.map((c) => (
              <Link
                key={c.id}
                to={`/collections/${c.id}`}
                className="group rounded-lg overflow-hidden bg-card shadow-sm border border-border hover:shadow-md transition-shadow"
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
        )}

        {showCreate && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowCreate(false)}
          >
            <div
              className="bg-card rounded-xl border border-border p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-heading font-bold text-xl mb-4 text-foreground">
                New Collection
              </h3>
              <div className="space-y-3">
                <input
                  className="w-full px-3 py-2.5 rounded-lg bg-background border border-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Collection name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <textarea
                  className="w-full px-3 py-2.5 rounded-lg bg-background border border-input text-foreground text-sm h-20 resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Description (optional)"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">
                    Thumbnail (optional)
                  </label>
                  <label className="w-24 h-24 rounded-lg border-2 border-dashed border-input flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary transition-colors">
                    <input type="file" accept="image/*" onChange={onThumb} className="hidden" />
                    {thumbPreview ? (
                      <img src={thumbPreview} className="w-full h-full object-cover" alt="" />
                    ) : (
                      <span className="text-muted-foreground text-xs">Upload</span>
                    )}
                  </label>
                </div>
                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">
                    Who can add projects?
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setWhoCanAdd("owner")}
                      className={`flex-1 py-2 rounded-lg text-sm font-semibold border ${
                        whoCanAdd === "owner"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-input text-foreground"
                      }`}
                    >
                      Just Me
                    </button>
                    <button
                      onClick={() => setWhoCanAdd("everyone")}
                      className={`flex-1 py-2 rounded-lg text-sm font-semibold border ${
                        whoCanAdd === "everyone"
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
                    onClick={() => setShowCreate(false)}
                    className="flex-1 py-2.5 rounded-lg border border-input text-foreground font-semibold text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submit}
                    disabled={busy}
                    className="flex-1 py-2.5 rounded-lg bg-primary text-primary-foreground font-bold text-sm disabled:opacity-50"
                  >
                    {busy ? "..." : "Create"}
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

export default Collections;
