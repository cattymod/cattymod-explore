import { useState, useMemo, useCallback, useEffect } from "react";
import { Search } from "lucide-react";
import Header from "@/components/Header";
import CommunityNav from "@/components/CommunityNav";
import PadletMigrationCard from "@/components/PadletMigrationCard";
import ProjectCard from "@/components/ProjectCard";
import { getProjects, toggleReaction, type Project, type ProjectReaction } from "@/lib/projects";
import { getProfilesByUserIds } from "@/lib/profiles";

const Index = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [usernames, setUsernames] = useState<Record<string, string | null>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadProjects = useCallback(async () => {
    const data = await getProjects();
    setProjects(data);
    const ownerIds = data.map((p) => p.owner_id).filter(Boolean) as string[];
    const profileMap = await getProfilesByUserIds(ownerIds);
    const map: Record<string, string | null> = {};
    Object.values(profileMap).forEach((p) => {
      map[p.user_id] = p.username;
    });
    setUsernames(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const regularProjects = useMemo(() => projects.filter((project) => project.category !== "jr"), [projects]);

  const filtered = useMemo(() => {
    if (!search.trim()) return regularProjects;
    const q = search.toLowerCase();
    return regularProjects.filter(
      (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
  }, [regularProjects, search]);

  const handleReaction = useCallback(async (id: string, reaction: ProjectReaction) => {
    await toggleReaction(id, reaction);
    await loadProjects();
  }, [loadProjects]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-5xl mx-auto px-4 py-6">
        <CommunityNav />
        <div className="relative max-w-md mx-auto mb-8">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-card border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          <PadletMigrationCard />
          {!loading && filtered.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              onReact={handleReaction}
              onChanged={loadProjects}
              ownerUsername={p.owner_id ? usernames[p.owner_id] ?? null : null}
            />
          ))}
        </div>
        {loading ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">Loading projects...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-lg font-semibold">
              {regularProjects.length === 0 ? "No projects yet!" : "No projects found."}
            </p>
            {regularProjects.length === 0 && (
              <p className="text-muted-foreground text-sm mt-2">Projects shared to CattyMod will appear here.</p>
            )}
          </div>
        ) : null}
      </main>
    </div>
  );
};

export default Index;
