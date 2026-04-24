import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  getMyProfile,
  isUsernameAvailable,
  setUsername,
  validateUsername,
} from "@/lib/profiles";
import { toast } from "sonner";

const UsernamePrompt = () => {
  const { user, loading } = useAuth();
  const [needsUsername, setNeedsUsername] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !user) {
      setNeedsUsername(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const p = await getMyProfile();
      if (!cancelled) setNeedsUsername(!p?.username);
    })();
    return () => {
      cancelled = true;
    };
  }, [user, loading]);

  if (!needsUsername) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = value.trim();
    const formatErr = validateUsername(name);
    if (formatErr) {
      setErr(formatErr);
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const free = await isUsernameAvailable(name);
      if (!free) {
        setErr("That username is taken");
        setBusy(false);
        return;
      }
      await setUsername(name);
      toast.success(`Welcome, @${name}!`);
      setNeedsUsername(false);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to set username");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-xl p-6 shadow-lg">
        <h2 className="font-heading font-extrabold text-xl text-foreground mb-1">
          Pick a username
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          This is how others will see you on CattyMod.
        </p>
        <form onSubmit={submit} className="space-y-3">
          <div className="flex items-center rounded-lg bg-background border border-input focus-within:ring-2 focus-within:ring-ring px-3">
            <span className="text-muted-foreground text-sm">@</span>
            <input
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="your_username"
              maxLength={20}
              className="flex-1 bg-transparent py-2.5 px-1 text-sm text-foreground focus:outline-none"
            />
          </div>
          {err && <p className="text-xs text-destructive">{err}</p>}
          <p className="text-xs text-muted-foreground">
            3-20 characters. Letters, numbers, underscores or hyphens.
          </p>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-50"
          >
            {busy ? "Saving..." : "Save username"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default UsernamePrompt;
