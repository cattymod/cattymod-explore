import { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Flag } from "lucide-react";
import { downloadProjectFile, type Project } from "@/lib/projects";
import ProjectDetailModal from "./ProjectDetailModal";
import { toast } from "sonner";

interface Props {
  project: Project;
  onToggleLike: (id: string) => void | Promise<void>;
  onChanged?: () => void;
  ownerUsername?: string | null;
}

const ProjectCard = ({ project, onToggleLike, onChanged, ownerUsername }: Props) => {
  const [showDownload, setShowDownload] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [liking, setLiking] = useState(false);

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (liking) return;
    setLiking(true);
    setAnimating(true);
    setTimeout(() => setAnimating(false), 300);
    try {
      await onToggleLike(project.id);
    } catch {
      toast.error("Couldn't save your heart. Please try again.");
    } finally {
      setLiking(false);
    }
  };

  const handleCardClick = () => {
    setShowDetail(true);
  };

  const handleThumbnailClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (project.category === "jr") {
      downloadProjectFile(project);
    } else {
      window.open(`https://studio.cattymod.app/?project_url=${encodeURIComponent(project.sb3_url)}`, "_blank");
    }
  };

  return (
    <>
      <div
        className="group rounded-lg overflow-hidden bg-card shadow-sm border border-border hover:shadow-md transition-shadow cursor-pointer"
        onClick={handleCardClick}
      >
        <div className="aspect-square overflow-hidden" onClick={handleThumbnailClick}>
          <img
            src={project.thumbnail_url}
            alt={project.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            loading="lazy"
          />
        </div>
        <div className="p-3">
          <h3 className="font-heading font-bold text-sm truncate text-card-foreground">{project.name}</h3>
          {ownerUsername ? (
            <Link
              to={`/users/${ownerUsername}`}
              onClick={(e) => e.stopPropagation()}
              className="text-xs text-muted-foreground hover:text-primary transition-colors block truncate mt-0.5"
            >
              By @{ownerUsername}
            </Link>
          ) : project.owner_id ? null : (
            <p className="text-xs text-muted-foreground/70 italic mt-0.5">By anonymous</p>
          )}
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{project.description}</p>
          <div className="flex items-center justify-between mt-2">
            {project.extensions && (
              <div className="flex flex-wrap gap-1 max-w-[60%]">
                {project.extensions.split(",").map((ext) => (
                  <span
                    key={ext.trim()}
                    className="text-[10px] bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full truncate"
                  >
                    {ext.trim()}
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={handleLike}
                disabled={liking}
                className="flex items-center gap-1"
                aria-label={project.likedByUser ? "Unlike" : "Like"}
              >
                <Heart
                  size={16}
                  className={`transition-colors ${animating ? "animate-heart-pop" : ""} ${
                    project.likedByUser ? "fill-heart-active text-heart-active" : "text-muted-foreground hover:text-heart"
                  }`}
                />
                <span className="text-xs text-muted-foreground">{project.likes}</span>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  window.open("https://forms.gle/wwyN9CySjCCU4CYd6", "_blank");
                }}
                className="text-muted-foreground hover:text-destructive transition-colors"
                aria-label="Report"
              >
                <Flag size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
      {showDetail && (
        <ProjectDetailModal
          project={project}
          onClose={() => setShowDetail(false)}
          onToggleLike={onToggleLike}
          onChanged={onChanged}
        />
      )}
    </>
  );
};

export default ProjectCard;
