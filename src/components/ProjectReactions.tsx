import { useState } from "react";
import { toast } from "sonner";
import {
  PROJECT_REACTIONS,
  type Project,
  type ProjectReaction,
} from "@/lib/projects";

interface Props {
  project: Project;
  onReact: (id: string, reaction: ProjectReaction) => void | Promise<void>;
  compact?: boolean;
}

const ProjectReactions = ({ project, onReact, compact = false }: Props) => {
  const [busy, setBusy] = useState<ProjectReaction | null>(null);

  const handleReact = async (reaction: ProjectReaction) => {
    if (busy) return;
    setBusy(reaction);
    try {
      await onReact(project.id, reaction);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save your reaction.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={`flex items-center ${compact ? "gap-1" : "gap-2"}`} aria-label="Project reactions">
      {PROJECT_REACTIONS.map((reaction) => {
        const count = project.reactionCounts[reaction];
        const selected = project.reaction === reaction;
        return (
          <button
            key={reaction}
            type="button"
            onClick={() => void handleReact(reaction)}
            disabled={busy !== null}
            aria-label={`${selected ? "Remove" : "Add"} ${reaction} reaction${count ? `, ${count}` : ""}`}
            aria-pressed={selected}
            className={`inline-flex items-center gap-1 rounded-md disabled:opacity-50 ${
              compact ? "px-1 py-1 text-xs" : "px-2 py-1.5 text-sm"
            } ${selected ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary"}`}
          >
            <span aria-hidden="true">{reaction}</span>
            {count > 0 && <span>{count}</span>}
          </button>
        );
      })}
    </div>
  );
};

export default ProjectReactions;
