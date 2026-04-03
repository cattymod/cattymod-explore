import { useState } from "react";
import { Heart, X, Download } from "lucide-react";
import type { Project } from "@/lib/projects";

interface Props {
  project: Project;
  onClose: () => void;
  onToggleLike: (id: string) => void;
  onDownload: () => void;
}

const ProjectDetailModal = ({ project, onClose, onToggleLike, onDownload }: Props) => {
  const [animating, setAnimating] = useState(false);

  const handleLike = () => {
    setAnimating(true);
    onToggleLike(project.id);
    setTimeout(() => setAnimating(false), 300);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-card rounded-xl shadow-2xl max-w-2xl w-full mx-4 border border-border overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col sm:flex-row">
          {/* Thumbnail */}
          <div className="sm:w-1/2 aspect-square sm:aspect-auto sm:min-h-[280px] overflow-hidden bg-muted flex-shrink-0">
            <img
              src={project.thumbnail_url}
              alt={project.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Info */}
          <div className="sm:w-1/2 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-heading font-bold text-xl text-card-foreground leading-tight">
                  {project.name}
                </h2>
                <button
                  onClick={onClose}
                  className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0 mt-0.5"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>

              <p className="text-sm text-muted-foreground mt-3 whitespace-pre-wrap">
                {project.description || "No description provided."}
              </p>

              {project.extensions && (
                <div className="mt-4">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Extensions
                  </span>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {project.extensions.split(",").map((ext) => (
                      <span
                        key={ext.trim()}
                        className="text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full"
                      >
                        {ext.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
              <button
                onClick={handleLike}
                className="flex items-center gap-1.5 group/like"
                aria-label={project.likedByUser ? "Unlike" : "Like"}
              >
                <Heart
                  size={20}
                  className={`transition-colors ${animating ? "animate-heart-pop" : ""} ${
                    project.likedByUser
                      ? "fill-heart-active text-heart-active"
                      : "text-muted-foreground group-hover/like:text-heart"
                  }`}
                />
                <span className="text-sm text-muted-foreground">{project.likes}</span>
              </button>

              <button
                onClick={onDownload}
                className="flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
              >
                <Download size={16} />
                Download .sb3
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetailModal;
