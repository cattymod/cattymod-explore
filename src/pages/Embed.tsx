import { useState, useEffect } from "react";
import { getProjects, type Project } from "@/lib/projects";
import RichText from "@/components/RichText";

const Embed = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getProjects().then((data) => {
      setProjects(data.slice(0, 3));
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#182125" }}>
        <img
          src="https://cattymod.app/assets/Rolling@1x-1.0s-200px-200px.gif"
          alt="Loading..."
          className="w-12 h-12"
          style={{ filter: "brightness(0) invert(1)" }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4" style={{ background: "#182125", color: "#e2e8f0" }}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-bold tracking-wide" style={{ color: "#94a3b8" }}>
          Latest Projects
        </h2>
        <a
          href="https://cattymod.app/explore"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold hover:underline"
          style={{ color: "#60a5fa" }}
        >
          See More →
        </a>
      </div>
      <div className="flex gap-3">
        {projects.map((p) => (
          <a
            key={p.id}
            href={`https://cattymod.app/explore/projects/${p.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-w-0 rounded-lg overflow-hidden border transition-transform hover:scale-[1.02]"
            style={{ background: "#1e2a30", borderColor: "#2a3a42" }}
          >
            <div className="aspect-video overflow-hidden">
              <img
                src={p.thumbnail_url}
                alt={p.name}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="p-2">
              <p className="text-xs font-bold truncate" style={{ color: "#e2e8f0" }}>
                {p.name}
              </p>
              <RichText className="text-[10px] truncate mt-0.5" linkify={false} style={{ color: "#64748b" }}>{p.description}</RichText>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};

export default Embed;
