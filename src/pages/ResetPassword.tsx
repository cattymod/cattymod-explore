import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";

export default function ResetPassword() {
  const [recovery, setRecovery] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const isRecoveryLink = hash.get("type") === "recovery";
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) { setRecovery(true); setChecking(false); }
    });
    supabase.auth.getSession().then(async ({ data }) => {
      if (isRecoveryLink && data.session) {
        const { data: verified, error } = await supabase.auth.getUser();
        setRecovery(!error && !!verified.user);
      }
      setChecking(false);
    });
    return () => subscription.unsubscribe();
  }, []);
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setError("");
    if (password !== confirm) { setError("Passwords don't match."); return; }
    if (!recovery) { setError("Open a valid password reset link first."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSaved(true);
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn't reset your password."); }
    finally { setBusy(false); }
  };
  const fieldClass = "mt-1 w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm";
  return <div className="min-h-screen bg-background"><Header /><main className="mx-auto max-w-md px-4 py-10">
    <h2 className="text-2xl font-heading font-extrabold mb-4">Reset your password</h2>
    {checking ? <p role="status">Checking your reset link…</p> : saved ? <><p role="status">Your password has been updated.</p><Button asChild className="mt-4"><Link to="/">Continue to CattyMod</Link></Button></> : !recovery ? <><p className="text-sm text-muted-foreground">This reset link is missing or expired. Request a new link from the sign-in page.</p><Button asChild className="mt-4" variant="outline"><Link to="/auth">Back to sign in</Link></Button></> : <form onSubmit={save} className="space-y-4">
      <label className="block text-sm font-semibold">New password<input type="password" minLength={8} required autoComplete="new-password" className={fieldClass} value={password} onChange={e => setPassword(e.target.value)} disabled={busy} /></label>
      <label className="block text-sm font-semibold">Confirm new password<input type="password" minLength={8} required autoComplete="new-password" className={fieldClass} value={confirm} onChange={e => setConfirm(e.target.value)} disabled={busy} /></label>
      <p className="text-xs text-muted-foreground">Use at least 8 characters.</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving…" : "Save new password"}</Button>
    </form>}
  </main></div>;
}
