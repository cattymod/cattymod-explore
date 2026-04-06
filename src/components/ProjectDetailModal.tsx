import { useState, useEffect } from "react";
import { Heart, X, Download, ExternalLink, Pencil, Flag, Trash2 } from "lucide-react";
import type { Project } from "@/lib/projects";
import { updateProject, deleteProject } from "@/lib/projects";
import { useAuth } from "@/hooks/useAuth";

interface Props {
  project: Project;
  onClose: () => void;
  onToggleLike: (id: string) => void;
  onProjectUpdated?: () => void;
}

const ProjectDetailModal = ({ project, onClose, onToggleLike, onProjectUpdated }: Props) => {
  const { user } = useAuth();
  const [animating, setAnimating] = useState(false);
  const [visible, setVisible] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(project.name);
  const [editDescription, setEditDescription] = useState(project.description);
  const [editExtensions, setEditExtensions] = useState(project.extensions);
  const [saving, setSaving] = useState(false);

  const isOwner = user && project.user_id && user.id === project.user_id;

  useEffect(() => {
    setVisible(true);
  }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 300);
  };

  const handleLike = () => {
    setAnimating(true);
    onToggleLike(project.id);
    setTimeout(() => setAnimating(false), 300);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProject(project.id, {
        name: editName.trim(),
        description: editDescription.trim(),
        extensions: editExtensions.trim(),
      });
      setEditing(false);
      onProjectUpdated?.();
    } catch {
      // silent fail
    }
    setSaving(false);
  };

  const inputClass =
    "w-full px-2 py-1.5 rounded-md bg-background border border-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring";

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
          <div className="sm:w-1/2 aspect-square sm:aspect-auto sm:min-h-[280px] overflow-hidden bg-muted flex-shrink-0">
            <img src={project.thumbnail_url} alt={project.name} className="w-full h-full object-cover" />
          </div>

          <div className="sm:w-1/2 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                {editing ? (
                  <input className={inputClass} value={editName} onChange={(e) => setEditName(e.target.value)} />
                ) : (
                  <h2 className="font-heading font-bold text-xl text-card-foreground leading-tight">
                    {project.name}
                  </h2>
                )}
                <div className="flex items-center gap-1.5 flex-shrink-0 mt-0.5">
                  {isOwner && !editing && (
                    <button
                      onClick={() => setEditing(true)}
                      className="text-muted-foreground hover:text-primary transition-colors"
                      aria-label="Edit"
                    >
                      <Pencil size={16} />
                    </button>
                  )}
                  <button onClick={handleClose} className="text-muted-foreground hover:text-foreground transition-colors" aria-label="Close">
                    <X size={20} />
                  </button>
                </div>
              </div>

              {editing ? (
                <textarea
                  className={inputClass + " resize-none h-20 mt-3"}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              ) : (
                <p className="text-sm text-muted-foreground mt-3 whitespace-pre-wrap">
                  {project.description || "No description provided."}
                </p>
              )}

              {editing ? (
                <div className="mt-3">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Extensions</span>
                  <input className={inputClass + " mt-1"} value={editExtensions} onChange={(e) => setEditExtensions(e.target.value)} />
                </div>
              ) : (
                project.extensions && (
                  <div className="mt-4">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Extensions</span>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {project.extensions.split(",").map((ext) => (
                        <span key={ext.trim()} className="text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full">
                          {ext.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )
              )}

              {editing && (
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="px-4 py-1.5 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save"}
                  </button>
                  <button
                    onClick={() => {
                      setEditing(false);
                      setEditName(project.name);
                      setEditDescription(project.description);
                      setEditExtensions(project.extensions);
                    }}
                    className="px-4 py-1.5 rounded-md border border-input text-sm font-semibold hover:bg-secondary"
                  >
                    Cancel
                  </button>
                  {isOwner && (
                    <button
                      onClick={async () => {
                        if (confirm("Are you sure you want to delete this project?")) {
                          await deleteProject(project.id);
                          onProjectUpdated?.();
                          handleClose();
                        }
                      }}
                      className="px-4 py-1.5 rounded-md bg-destructive text-destructive-foreground text-sm font-semibold hover:opacity-90"
                    >
                      <Trash2 size={14} className="inline mr-1" />
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
              <div className="flex items-center gap-3">
                <button onClick={handleLike} className="flex items-center gap-1.5 group/like" aria-label={project.likedByUser ? "Unlike" : "Like"}>
                  <Heart
                    size={20}
                    className={`transition-colors ${animating ? "animate-heart-pop" : ""} ${
                      project.likedByUser ? "fill-heart-active text-heart-active" : "text-muted-foreground group-hover/like:text-heart"
                    }`}
                  />
                  <span className="text-sm text-muted-foreground">{project.likes}</span>
                </button>
                <button
                  onClick={() => window.open("https://github.com/cattymod/cattymod.github.io/issues/new/choose", "_blank")}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                  aria-label="Report"
                >
                  <Flag size={16} />
                </button>
              </div>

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
                  onClick={() =>
                    window.open(`https://studio.cattymod.app/?project_url=${encodeURIComponent(project.sb3_url)}`, "_blank")
                  }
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
