import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Upload as UploadIcon } from "lucide-react";
import Header from "@/components/Header";
import { addProject } from "@/lib/projects";

const Upload = () => {
  const navigate = useNavigate();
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

  // Listen for SB3 message from parent/editor
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Only accept messages from trusted origin
      if (!event.origin.includes("cattymod.app") && !event.origin.includes("catty-mod-hub.lovable.app")) return;

      if (event.data?.action === "receiveSB3" && event.data?.data && event.data?.name) {
        try {
          const byteCharacters = atob(event.data.data);
          const byteNumbers = new Array(byteCharacters.length).fill(0).map((_, i) => byteCharacters.charCodeAt(i));
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: "application/zip" });
          const file = new File([blob], event.data.name);
          setSb3File(file);
          setError("");
        } catch (err) {
          console.error("Failed to import SB3 from message", err);
          alert("Error: Project couldn't import. Save it as an SB3 and upload it here.");
        }
      }
    };

    window.addEventListener("message", handleMessage);

    // If no SB3 is received after 1 second, alert user
    const timeout = setTimeout(() => {
      if (!sb3File) {
        alert("Error: Project couldn't import. Save it as an SB3 and upload it here.");
      }
    }, 1000);

    return () => {
      window.removeEventListener("message", handleMessage);
      clearTimeout(timeout);
    };
  }, [sb3File]);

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
            <label className="text-sm font-semibold text-foreground mb-1 block">Any Extensions Used</label>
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
            <label className="text-sm font-semibold text-foreground mb-1 block">SB3 File *</label>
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
