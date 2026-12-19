import { downloadProjectFile, type Project } from "@/lib/projects";

interface Props {
  project: Project;
  onClose: () => void;
}

const DownloadModal = ({ project, onClose }: Props) => {
  const handleDownload = () => {
    downloadProjectFile(project);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card rounded-lg p-6 shadow-xl max-w-sm w-full mx-4 border border-border" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-heading font-bold text-lg text-card-foreground">Download Project</h2>
        <p className="text-muted-foreground text-sm mt-2">
          Do you want to download <strong>{project.name}</strong> as a {project.category === "jr" ? "SJR" : "CMP"} file?
        </p>
        <div className="flex gap-3 mt-5 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-md text-sm font-semibold bg-secondary text-secondary-foreground hover:opacity-80 transition-opacity"
          >
            No
          </button>
          <button
            onClick={handleDownload}
            className="px-4 py-2 rounded-md text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
          >
            Yes
          </button>
        </div>
      </div>
    </div>
  );
};

export default DownloadModal;
