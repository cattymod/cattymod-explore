import { useState, useEffect, useRef } from "react";
import { Heart, X, Download, ExternalLink, Pencil, Trash2, Save } from "lucide-react";
import { downloadProjectFile, getStudioUrl, updateProject, deleteProject, type Project } from "@/lib/projects";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { toast } from "sonner";
import Comments from "@/components/Comments";
import { validateProjectArchive } from "@/lib/projectArchive";

import ProjectSizeFields from "@/components/ProjectSizeFields";

interface Props {
  project: Project;
  onClose: () => void;
  initialEditing?: boolean;
  onToggleLike: (id: string) => void | Promise<void>;
  onChanged?: () => void | Promise<void>;
}

const ProjectDetailModal = ({ project, onClose, onToggleLike, onChanged, initialEditing = false }: Props) => {
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const [animating, setAnimating] = useState(false);
  const [liking, setLiking] = useState(false);
  const [visible, setVisible] = useState(false);
  const [editing, setEditing] = useState(initialEditing);
  const [width, setWidth] = useState(project.width ?? 640);
  const [height, setHeight] = useState(project.height ?? 360);
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [extensions, setExtensions] = useState(project.extensions);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [sb3File, setSb3File] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [validatingFile, setValidatingFile] = useState(false);
  const sb3Ref = useRef<HTMLInputElement>(null);
  const thumbRef = useRef<HTMLInputElement>(null);

  const isOwner = (!!user && !!project.owner_id && user.id === project.owner_id) || isAdmin;
  const projectFileType = project.category === "jr" ? "SJR" : "CMP";

  useEffect(() => {
    setVisible(true);
  }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 300);
  };

  const handleLike = async () => {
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

  const save = async () => {
    setBusy(true);
    try {
      await updateProject(project.id, {
        name: name.trim(),
        description: description.trim(),
        extensions: extensions.trim(),
        thumbnailFile: thumbFile,
        sb3File,
        width,
        height,
      });
      await onChanged?.();
      toast.success(sb3File ? `${projectFileType} file replaced` : "Saved");
      setEditing(false);
      setThumbFile(null);
      setSb3File(null);
    } catch (e: any) {
      toast.error(e.message || "Failed");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm("Delete this project? This cannot be undone.")) return;
    setBusy(true);
    try {
      await deleteProject(project.id);
      toast.success("Deleted");
      onChanged?.();
      handleClose();
    } catch (e: any) {
      toast.error(e.message || "Failed");
      setBusy(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit project"
    >
      <div
        className={`bg-card rounded-xl shadow-2xl max-w-2xl w-full mx-4 border border-border max-h-[90dvh] overflow-y-auto transform transition-all duration-300 ${
          visible ? "scale-100 opacity-100" : "scale-95 opacity-0"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col sm:flex-row">
          <div className="sm:w-1/2 aspect-square sm:aspect-auto sm:min-h-[280px] overflow-hidden bg-muted flex-shrink-0 relative">
            <img src={project.thumbnail_url} alt={project.name} className="w-full h-full object-cover" />
            {editing && (
              <button
                onClick={() => thumbRef.current?.click()}
                className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-black/70 text-white text-xs font-semibold"
              >
                {thumbFile ? "✓ New thumb" : "Change thumb"}
              </button>
            )}
            <input
              ref={thumbRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setThumbFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="sm:w-1/2 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                {editing ? (
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="flex-1 px-2 py-1 rounded-md bg-background border border-input text-foreground font-bold"
                  />
                ) : (
                  <h2 className="font-heading font-bold text-xl text-card-foreground leading-tight">
                    {project.name}
                  </h2>
                )}
                <button
                  onClick={handleClose}
                  className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0 mt-0.5"
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>

              {editing ? (
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full mt-3 px-2 py-1 rounded-md bg-background border border-input text-foreground text-sm h-20 resize-none"
                />
              ) : (
                <p className="text-sm text-muted-foreground mt-3 whitespace-pre-wrap">
                  {project.description || "No description provided."}
                </p>
              )}

              {editing ? (
                <input
                  value={extensions}
                  onChange={(e) => setExtensions(e.target.value)}
                  placeholder="Extensions (comma separated)"
                  className="w-full mt-3 px-2 py-1 rounded-md bg-background border border-input text-foreground text-sm"
                />
              ) : (
                project.extensions && (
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
                )
              )}

              {editing && <ProjectSizeFields width={width} height={height} onWidth={setWidth} onHeight={setHeight} disabled={busy} />}

              {editing && (
                <div className="mt-3">
                  <input
                    ref={sb3Ref}
                    type="file"
                    className="hidden"
                    aria-label={`Replacement ${projectFileType} file`}
                    disabled={busy || validatingFile}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      setSb3File(null);
                      setValidatingFile(true);
                      try {
                        await validateProjectArchive(file);
                        setSb3File(file);
                      } catch (error) {
                        toast.error(error instanceof Error ? error.message : "Not a valid project.");
                      } finally {
                        setValidatingFile(false);
                      }
                    }}
                  />
                  <button
                    onClick={() => sb3Ref.current?.click()}
                    disabled={busy || validatingFile}
                    className="text-xs px-2 py-1 rounded-md border border-input text-foreground"
                  >
                    {validatingFile
                      ? `Checking ${projectFileType} file…`
                      : sb3File
                        ? `✓ ${sb3File.name}`
                        : `Replace ${projectFileType} file`}
                  </button>
                  {sb3File && <p className="text-xs text-muted-foreground mt-2">Click Save to replace the {projectFileType} file.</p>}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-6 pt-4 border-t border-border gap-2 flex-wrap">
              <button
                onClick={handleLike}
                disabled={liking}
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

              <div className="flex items-center gap-2 flex-wrap justify-end">
                {isOwner && (
                  <>
                    {!editing && (
                      <button
                        onClick={() => setEditing(true)}
                        className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-secondary text-secondary-foreground hover:opacity-80"
                      >
                        <Pencil size={12} /> Edit
                      </button>
                    )}
                    <button
                      onClick={remove}
                      disabled={busy}
                      className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold border border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </>
                )}
                {editing && (
                  <button
                    onClick={save}
                    disabled={busy || validatingFile}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold bg-primary text-primary-foreground disabled:opacity-50"
                  >
                    <Save size={12} /> {busy ? "Saving…" : "Save"}
                  </button>
                )}
                {!editing && (
                  <>
                    <button
                      onClick={() => downloadProjectFile(project)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold bg-secondary text-secondary-foreground hover:opacity-80 transition-opacity"
                    >
                      <Download size={16} />
                      Download {projectFileType}
                    </button>
                    {project.category !== "jr" && <button
                      onClick={() =>
                        window.open(
                          getStudioUrl(project),
                          "_blank"
                        )
                      }
                      className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                    >
                      <ExternalLink size={14} />
                      Open in CattyMod
                    </button>}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
        <Comments projectId={project.id} />
      </div>
    </div>
  );
};

export default ProjectDetailModal;
