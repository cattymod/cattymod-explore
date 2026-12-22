import { useState, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Upload as UploadIcon } from "lucide-react";
import ProjectSizeFields from "@/components/ProjectSizeFields";
import Header from "@/components/Header";
import { addProject } from "@/lib/projects";
import { validateProjectArchive } from "@/lib/projectArchive";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import RichTextEditor from "@/components/RichTextEditor";

const Upload = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [params] = useSearchParams();
  const [category, setCategory] = useState<"cattymod" | "jr">(params.get("category") === "jr" ? "jr" : "cattymod");
  const [validating, setValidating] = useState(false);
  const [width, setWidth] = useState(640);
  const [height, setHeight] = useState(360);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [extensions, setExtensions] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [sb3File, setSb3File] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const sb3InputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const projectFileType = category === "jr" ? "SJR" : "CMP";

  const handleThumbnail = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbnailFile(file);
    const reader = new FileReader();
    reader.onload = () => setThumbnailPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSb3 = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setSb3File(null);
    if (!file) return;
    setValidating(true);
    try {
      await validateProjectArchive(file);
      setSb3File(file);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Not a valid project.");
    } finally {
      setValidating(false);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) return setError("Project name is required.");
    if (!sb3File) return setError(`You must upload a valid ${projectFileType} file.`);
    setError("");
    setSubmitting(true);

    try {
      await addProject({
        name: name.trim(),
        description: description.trim(),
        extensions: extensions.trim(),
        thumbnailFile,
        sb3File,
        category,
        width,
        height,
      });
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Upload failed.");
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full px-3 py-2.5 rounded-lg bg-card border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm";

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-lg mx-auto px-4 py-8">
        <h2 className="font-heading font-extrabold text-2xl text-foreground mb-6">Share Your Project</h2>

        {!authLoading && !user && (
          <div role="note" className="mb-5 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
            <p className="font-semibold text-foreground">Posting as a Guest is not recommended.</p>
            <p className="mt-1 text-muted-foreground">
              It's recommended you <Link to="/auth" className="font-semibold text-primary hover:underline">Sign In</Link> so you can manage your projects later.
            </p>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label htmlFor="project-category" className="text-sm font-semibold text-foreground mb-1 block">Project section</label>
            <select id="project-category" value={category} onChange={e => setCategory(e.target.value === "jr" ? "jr" : "cattymod")} className={inputClass}>
              <option value="cattymod">CattyMod Projects</option>
              <option value="jr">CattyMod Jr Projects</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-semibold text-foreground mb-1 block">Project Name *</label>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="My Cool Project" />
          </div>

          <div>
            <label className="text-sm font-semibold text-foreground mb-1 block">Description</label>
            <RichTextEditor className="mt-1" value={description} onChange={setDescription} placeholder="What does your project do?" aria-label="Project description" />
          </div>

          <div>
            <label className="text-sm font-semibold text-foreground mb-1 block">Any Extensions Used (Leave blank if none)</label>
            <input className={inputClass} value={extensions} onChange={(e) => setExtensions(e.target.value)} placeholder="e.g. Box2D, Pen" />
          </div>

          <div>
            <label className="text-sm font-semibold text-foreground mb-1 block">Thumbnail (optional)</label>
            <input ref={thumbInputRef} type="file" accept="image/*" onChange={handleThumbnail} className="hidden" />
            <div
              onClick={() => thumbInputRef.current?.click()}
              className="w-32 h-32 rounded-lg border-2 border-dashed border-input flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary transition-colors"
            >
              {thumbnailPreview ? (
                <img src={thumbnailPreview} alt="Thumbnail" className="w-full h-full object-cover" />
              ) : (
                <span className="text-muted-foreground text-xs text-center px-2">Click to upload</span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">Leave empty to use default thumbnail</p>
          </div>

          <div>
            <label className="text-sm font-semibold text-foreground mb-1 block">{projectFileType} Files *</label>
            <input ref={sb3InputRef} type="file" onChange={handleSb3} className="hidden" />
            <Button
              variant="outline"
              disabled={validating || submitting}
              onClick={() => sb3InputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-input bg-card text-foreground hover:bg-secondary transition-colors text-sm"
            >
              <UploadIcon size={16} />
              {validating ? "Checking project…" : sb3File ? sb3File.name : `Choose ${projectFileType} file`}
            </Button>
          </div>

          <ProjectSizeFields width={width} height={height} onWidth={setWidth} onHeight={setHeight} disabled={submitting} />

          {error && <p className="text-destructive text-sm font-semibold">{error}</p>}

          <Button
            onClick={handleSubmit}
            disabled={submitting || validating}
            className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition-opacity mt-2 disabled:opacity-50"
          >
            {submitting ? "Uploading..." : "Share to CattyMod"}
          </Button>
        </div>
      </main>
    </div>
  );
};

export default Upload;
