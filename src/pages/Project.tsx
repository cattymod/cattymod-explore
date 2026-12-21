import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Download,
  ExternalLink,
  Heart,
  Pencil,
  ListOrdered,
} from "lucide-react";
import Comments from "@/components/Comments";
import Header from "@/components/Header";
import ProjectDetailModal from "@/components/ProjectDetailModal";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import {
  DEFAULT_AVATAR,
  getProfilesByUserIds,
  type Profile,
} from "@/lib/profiles";
import {
  downloadProjectFile,
  getProjectById,
  getProjectEmbedUrl,
  getStudioUrl,
  toggleLike,
  type Project as ProjectType,
} from "@/lib/projects";
import { toast } from "sonner";

const Project = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = useIsAdmin();

  const [project, setProject] = useState<ProjectType | null>(null);
  const [ownerProfile, setOwnerProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const loadSequence = useRef(0);

  const loadProject = useCallback(async () => {
    if (!id) return null;

    const sequence = ++loadSequence.current;
    const loadedProject = await getProjectById(id);

    if (sequence !== loadSequence.current) return null;

    setProject(loadedProject);

    if (!loadedProject) {
      setOwnerProfile(null);
      setNotFound(true);
      return null;
    }

    setNotFound(false);

    if (loadedProject.owner_id) {
      const profiles = await getProfilesByUserIds([
        loadedProject.owner_id,
      ]);

      if (sequence !== loadSequence.current) return null;

      setOwnerProfile(
        profiles[loadedProject.owner_id] ?? null
      );
    } else {
      setOwnerProfile(null);
    }

    return loadedProject;
  }, [id]);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setNotFound(false);
    setProject(null);
    setOwnerProfile(null);

    loadProject()
      .catch((error) => {
        if (active) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Couldn't load this project."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      loadSequence.current += 1;
    };
  }, [loadProject]);

  const handleToggleLike = async (projectId: string) => {
    await toggleLike(projectId);
    await loadProject();
  };

  const handleLike = async () => {
    if (!project) return;

    try {
      await handleToggleLike(project.id);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't save your heart. Please try again."
      );
    }
  };

  const handleProjectChanged = async () => {
    try {
      const updatedProject = await loadProject();

      if (!updatedProject) navigate("/");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't refresh this project."
      );
    }
  };

  const isOwner =
    (!!user &&
      !!project?.owner_id &&
      user.id === project.owner_id) ||
    isAdmin;

  const isJrProject = project?.category === "jr";

  const projectFileType = isJrProject ? "SJR" : "CMP";

  const embedUrl = project
    ? getProjectEmbedUrl(project)
    : "";

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container max-w-6xl mx-auto px-4 py-10 text-center">
          <p className="text-muted-foreground">
            Loading project...
          </p>
        </main>
      </div>
    );
  }

  if (notFound || !project) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container max-w-6xl mx-auto px-4 py-20 text-center">
          <h2 className="font-heading font-extrabold text-2xl text-foreground">
            Project not found
          </h2>
          <Link
            to="/"
            className="inline-block mt-3 text-primary hover:underline"
          >
            Back to projects
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container max-w-6xl mx-auto px-4 py-6">
        {/* Project header */}
        <div className="flex items-center gap-3 mb-4">
<Link
  to={ownerProfile?.username ? `/users/${ownerProfile.username}` : "#"}
  className="shrink-0"
  aria-label={`View @${ownerProfile?.username ?? "user"}'s profile`}
>
  <img
    src={ownerProfile?.avatar_url || DEFAULT_AVATAR}
    alt=""
    className="w-12 h-12 rounded-full object-cover border border-border cursor-pointer hover:opacity-80 transition-opacity"
  />
</Link>
          <div className="min-w-0">
            <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-foreground truncate">
              {project.name}
            </h1>

            {ownerProfile?.username ? (
              <Link
                to={`/users/${ownerProfile.username}`}
                className="text-sm text-muted-foreground hover:text-primary"
              >
                @{ownerProfile.username}
              </Link>
            ) : (
              <span className="text-sm text-muted-foreground">
                {project.owner_id
                  ? "Community member"
                  : "By Guest"}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] items-start">
          {/* Project preview or Jr instructions */}
          <section className="min-w-0">
            {isJrProject ? (
              <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-3 rounded-xl bg-secondary">
                    <ListOrdered
                      size={24}
                      className="text-foreground"
                    />
                  </div>

                  <div>
                    <h2 className="font-heading font-bold text-xl text-foreground">
                      How to open this project
                    </h2>

                    <p className="text-sm text-muted-foreground">
                      Follow these steps to load this CattyMod Jr. project.
                    </p>
                  </div>
                </div>

                <ol className="space-y-5">
                  <li className="flex gap-3">
                    <span className="flex shrink-0 items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      1
                    </span>

                    <div>
                      <p className="font-semibold text-foreground">
                        Open CattyMod Jr.
                      </p>

                      <a
                        href="https://jr.cattymod.app"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline"
                      >
                        jr.cattymod.app{" "}
                        <ExternalLink
                          size={13}
                          className="inline"
                        />
                      </a>
                    </div>
                  </li>

                  <li className="flex gap-3">
                    <span className="flex shrink-0 items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      2
                    </span>

                    <div>
                      <p className="font-semibold text-foreground">
                        Create a new project
                      </p>

                      <p className="text-sm text-muted-foreground">
                        Start a blank project in CattyMod Jr.
                      </p>
                    </div>
                  </li>

                  <li className="flex gap-3">
                    <span className="flex shrink-0 items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      3
                    </span>

                    <div>
                      <p className="font-semibold text-foreground">
                        Open Project Info
                      </p>

                      <p className="text-sm text-muted-foreground">
                        Click the Project Info button in the top-right corner.
                      </p>
                    </div>
                  </li>

                  <li className="flex gap-3">
                    <span className="flex shrink-0 items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      4
                    </span>

                    <div>
                      <p className="font-semibold text-foreground">
                        Choose Open
                      </p>

                      <p className="text-sm text-muted-foreground">
                        Select the Open option to load an existing project.
                      </p>
                    </div>
                  </li>

                  <li className="flex gap-3">
                    <span className="flex shrink-0 items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      5
                    </span>

                    <div>
                      <p className="font-semibold text-foreground">
                        Download and upload the SJR file
                      </p>

                      <p className="text-sm text-muted-foreground">
                        Click the Download SJR button below to download this
                        project. Then select the downloaded SJR file when
                        prompted by CattyMod Jr.
                      </p>
                    </div>
                  </li>
                </ol>

                <button
                  onClick={() => downloadProjectFile(project)}
                  className="mt-7 w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:opacity-90"
                >
                  <Download size={17} />
                  Download SJR Project
                </button>
              </div>
            ) : project.sb3_url ? (
              <iframe
                src={embedUrl}
                title={`${project.name} project`}
                allow="fullscreen"
                className="w-full rounded-xl border border-border"
                style={{
                  aspectRatio: `${project.width ?? 640} / ${project.height ?? 480}`,
                  backgroundColor: "transparent",
                }}
              />
            ) : (
              <img
                src={project.thumbnail_url}
                alt={project.name}
                className="w-full object-contain rounded-xl border border-border bg-card"
                style={{
                  aspectRatio: `${project.width ?? 640} / ${project.height ?? 480}`,
                }}
              />
            )}
          </section>

          {/* Project information */}
          <aside className="bg-card border border-border rounded-xl p-5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-5">
              <button
                onClick={handleLike}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-md text-sm text-muted-foreground hover:text-heart"
                aria-label={
                  project.likedByUser ? "Unlike" : "Like"
                }
              >
                <Heart
                  size={17}
                  className={
                    project.likedByUser
                      ? "fill-heart-active text-heart-active"
                      : ""
                  }
                />
                {project.likes}
              </button>

              <button
                onClick={() => downloadProjectFile(project)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold bg-secondary text-secondary-foreground hover:opacity-80"
              >
                <Download size={15} />
                Download {projectFileType}
              </button>

              {!isJrProject && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() =>
                      window.open(
                        getStudioUrl(project),
                        "_blank",
                        "noopener,noreferrer"
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90"
                  >
                    <ExternalLink size={15} />
                    Open in CattyMod
                  </button>

                  {isOwner && (
                    <button
                      onClick={() => setEditModalOpen(true)}
                      className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary"
                      aria-label="Edit project"
                      title="Edit project"
                    >
                      <Pencil size={16} />
                    </button>
                  )}
                </div>
              )}
            </div>

            <h2 className="font-heading font-bold text-lg text-foreground">
              Description
            </h2>

            <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap break-words">
              {project.description || "No description provided."}
            </p>

            {project.extensions && (
              <div className="mt-5">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Extensions
                </h3>

                <div className="flex flex-wrap gap-1.5 mt-2">
                  {project.extensions
                    .split(",")
                    .map((extension) => (
                      <span
                        key={extension.trim()}
                        className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded-full"
                      >
                        {extension.trim()}
                      </span>
                    ))}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Comments */}
        <div className="mt-6 bg-card border border-border rounded-xl overflow-hidden">
          <Comments projectId={project.id} />
        </div>
      </main>

      {/* Edit project modal */}
      {editModalOpen && (
        <ProjectDetailModal
          project={project}
          initialEditing
          onClose={() => setEditModalOpen(false)}
          onToggleLike={handleToggleLike}
          onChanged={handleProjectChanged}
        />
      )}
    </div>
  );
};

export default Project;
