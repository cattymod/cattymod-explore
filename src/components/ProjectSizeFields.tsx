interface Props { width: number; height: number; onWidth: (value: number) => void; onHeight: (value: number) => void; disabled?: boolean }
export default function ProjectSizeFields({ width, height, onWidth, onHeight, disabled }: Props) {
  const inputClass = "w-full min-w-0 rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground";
  return <fieldset disabled={disabled} className="mt-3">
    <legend className="text-sm font-semibold mb-2">Project size</legend>
    <div className="flex items-end gap-3">
      <label className="min-w-0 flex-1 text-xs text-muted-foreground">Width<input aria-label="Project width" type="number" min={1} max={8192} step={1} required value={width || ""} onChange={e => onWidth(Number(e.target.value))} className={inputClass} /></label>
      <span className="pb-2 text-muted-foreground">x</span>
      <label className="min-w-0 flex-1 text-xs text-muted-foreground">Height<input aria-label="Project height" type="number" min={1} max={8192} step={1} required value={height || ""} onChange={e => onHeight(Number(e.target.value))} className={inputClass} /></label>
    </div>
  </fieldset>;
}
