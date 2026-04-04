import { useState } from "react";
import { Heart } from "lucide-react";
import type { Project } from "@/lib/projects";
import ProjectDetailModal from "./ProjectDetailModal";

interface Props {
  project: Project;
  onToggleLike: (id: string) => void;
}

const ProjectCard = ({ project, onToggleLike }: Props) => {
  const [showDetail, setShowDetail] = useState(false);
  const [animating, setAnimating] = useState(false);

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setAnimating(true);
    onToggleLike(project.id);
    setTimeout(() => setAnimating(false), 300);
  };

  const handleCardClick = () => {
    setShowDetail(true);
  };

  const handleThumbnailClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    // Send message to parent CattyMod iframe if it exists
    if (window.parent && window.parent !== window) {
      console.log("Sending project to parent iframe:", project.name);
      window.parent.postMessage(
        {
          action: "openProject",
          sb3_url: project.sb3_url,
          name: project.name
        },
        "*" // Replace "*" with the exact origin of CattyMod for security if possible
      );
    } else {
      // Fallback: open in new tab if no parent
      window.open(
        `https://studio.cattymod.app/?project_url=${encodeURIComponent(project.sb3_url)}`,
        "_blank"
      );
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
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{project.description}</p>
          <div className="flex items-center justify-between mt-2">
            {project.extensions && (
              <span className="text-[10px] bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full truncate max-w-[60%]">
                {project.extensions}
              </span>
            )}
            <button
              onClick={handleLike}
              className="flex items-center gap-1 ml-auto"
              aria-label={project.likedByUser ? "Unlike" : "Like"}
            >
              <Heart
                size={16}
                className={`transition-colors ${animating ? "animate-heart-pop" : ""} ${
                  project.likedByUser
                    ? "fill-heart-active text-heart-active"
                    : "text-muted-foreground hover:text-heart"
                }`}
              />
              <span className="text-xs text-muted-foreground">{project.likes}</span>
            </button>
          </div>
        </div>
      </div>

      {showDetail && (
        <ProjectDetailModal
          project={project}
          onClose={() => setShowDetail(false)}
          onToggleLike={onToggleLike}
        />
      )}
    </>
  );
};

export default ProjectCard;
