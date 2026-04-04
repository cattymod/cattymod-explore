import { useState, useEffect } from "react";
import { Heart, X, Download, ExternalLink } from "lucide-react";
import type { Project } from "@/lib/projects";

interface Props {
  project: Project;
  onClose: () => void;
  onToggleLike: (id: string) => void;
}

const ProjectDetailModal = ({ project, onClose, onToggleLike }: Props) => {
  const [animating, setAnimating] = useState(false);
  const [visible, setVisible] = useState(false);

  // Trigger show animation on mount
  useEffect(() => {
    setVisible(true);
  }, []);

  const handleClose = () => {
    setVisible(false); // trigger hide animation
    setTimeout(onClose, 300); // call onClose after animation
  };

  const handleLike = () => {
    setAnimating(true);
    onToggleLike(project.id);
    setTimeout(() => setAnimating(false), 300);
  };

  const handleOpenInCattyMod = () => {
    // Send message to parent/iframe to open project
    if (window.parent && window.parent !== window) {
      console.log("Sending project to parent iframe:", project.name);
      window.parent.postMessage(
        {
          action: "openProject",
          sb3_url: project.sb3_url,
          name: project.name
        },
        "*" // Replace "*" with CattyMod origin for security if possible
      );
    } else {
      // Fallback: open in new tab
      window.open(
        `https://studio.cattymod.app/?project_url=${encodeURIComponent(project.sb3_url)}`,
        "_blank"
      );
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      onClick={handleClose}
    >
      <div
        className={`bg-card rounded-xl shadow-2xl max-w-2xl w-full mx-4 border border-border overflow-hidden transform transition-all duration-300 ${
          visible ? "scale-100 opacity-100" : "scale-95 opacity-0"
        }`}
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
                  onClick={handleClose}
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

            {/* Buttons and Like */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
              {/* Like Button */}
              <button
                onClick={handleLike}
                className="flex items-center gap-1.5 group/like"
                aria-label={project.likedByUser ? "Unlike" : "Like"}
              >
                <Heart
                  size={20}
                  className={`transition-colors ${
                    animating ? "animate-heart-pop" : ""
                  } ${
                    project.likedByUser
                      ? "fill-heart-active text-heart-active"
                      : "text-muted-foreground group-hover/like:text-heart"
                  }`}
                />
                <span className="text-sm text-muted-foreground">{project.likes}</span>
              </button>

              {/* Download + Open in CattyMod Buttons */}
              <div className="flex flex-col items-end gap-2">
                <button
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = project.sb3_url;
                    a.download = project.sb3_filename;
                    a.click();
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold bg-secondary text-secondary-foreground hover:opacity-80 transition-opacity"
                >
                  <Download size={16} />
                  Download SB3
                </button>
                <button
                  onClick={handleOpenInCattyMod}
                  className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  <ExternalLink size={14} />
                  Open in CattyMod
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetailModal;
