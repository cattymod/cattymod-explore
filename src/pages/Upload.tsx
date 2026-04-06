import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Upload as UploadIcon, AlertTriangle } from "lucide-react";
import Header from "@/components/Header";
import { addProject } from "@/lib/projects";
import { useAuth } from "@/hooks/useAuth";

const Upload = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [extensions, setExtensions] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [sb3File, setSb3File] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const sb3InputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const handleThumbnail = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbnailFile(file);
    const reader = new FileReader();
    reader.onload = () => setThumbnailPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSb3 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.name.endsWith(".sb3")) {
      setSb3File(file);
      setError("");
    } else {
      setError("Please select a valid .sb3 file.");
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) return setError("Project name is required.");
    if (!sb3File) return setError("You must upload an .sb3 file.");
    setError("");
    setSubmitting(true);

    try {
      await addProject({
        name: name.trim(),
        description: description.trim(),
        extensions: extensions.trim(),
        thumbnailFile,
        sb3File,
        userId: user?.id,
      });
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Upload failed.");
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full px-3 py-2.5 rounded-lg bg-card border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm";

  // Show login prompt if not logged in and hasn't acknowledged
  if (!loading && !user && !acknowledged) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container max-w-lg mx-auto px-4 py-16 text-center">
          <AlertTriangle size={48} className="mx-auto text-primary mb-4" />
          <h2 className="font-heading font-extrabold text-xl text-foreground mb-3">
            It's recommended you log in before you upload.
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            Logging in lets you edit your project info later.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setAcknowledged(true)}
              className="px-6 py-2.5 rounded-lg border border-input bg-card text-foreground font-semibold text-sm hover:bg-secondary transition-colors"
            >
              Continue
            </button>
            <Link
              to="/auth"
              className="px-6 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              Login / Signup
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-lg mx-auto px-4 py-8">
        <h2 className="font-heading font-extrabold text-2xl text-foreground mb-6">Share Your Project</h2>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-semibold text-foreground mb-1 block">Project Name *</label>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="My Cool Project" />
          </div>

          <div>
            <label className="text-sm font-semibold text-foreground mb-1 block">Description</label>
            <textarea className={inputClass + " resize-none h-24"} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does your project do?" />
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
            <label className="text-sm font-semibold text-foreground mb-1 block">SB3 File * (We downloaded the file for you when you clicked share)</label>
            <input ref={sb3InputRef} type="file" accept=".sb3" onChange={handleSb3} className="hidden" />
            <button
              onClick={() => sb3InputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-input bg-card text-foreground hover:bg-secondary transition-colors text-sm"
            >
              <UploadIcon size={16} />
              {sb3File ? sb3File.name : "Choose .sb3 file"}
            </button>
          </div>

          {error && <p className="text-destructive text-sm font-semibold">{error}</p>}

          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition-opacity mt-2 disabled:opacity-50"
          >
            {submitting ? "Uploading..." : "Share to CattyMod"}
          </button>
        </div>
      </main>
    </div>
  );
};

export default Upload;
