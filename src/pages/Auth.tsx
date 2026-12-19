import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
  </svg>
);
const MicrosoftIcon = () => <svg width="18" height="18" viewBox="0 0 21 21" aria-hidden="true"><path fill="#f25022" d="M0 0h10v10H0z" /><path fill="#7fba00" d="M11 0h10v10H11z" /><path fill="#00a4ef" d="M0 11h10v10H0z" /><path fill="#ffb900" d="M11 11h10v10H11z" /></svg>;

type Mode = "signin" | "signup" | "forgot";
export default function Auth() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { if (!loading && user) navigate("/", { replace: true }); }, [user, loading, navigate]);

  const social = async (provider: "google" | "microsoft" | "lovable" | "apple") => {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) throw result.error;
    } catch {
      setError(provider === "apple" ? "Apple sign-in needs to be enabled by the site owner. Please use another sign-in option for now." : `Couldn't sign in with ${provider === "google" ? "Google" : provider === "microsoft" ? "Microsoft" : "Lovable"}. Please try again.`);
    } finally { setBusy(false); }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setNotice("If an account exists for this email, you'll receive a password reset link. Check your inbox and spam folder.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) setNotice("Check your email to confirm your account before signing in. Your username comes next.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Couldn't complete sign-in. Please try again."); }
    finally { setBusy(false); }
  };
  const changeMode = (next: Mode) => { setMode(next); setError(""); setNotice(""); setPassword(""); };
  const fieldClass = "mt-1 w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring";
  return <div className="min-h-screen bg-background"><Header /><main className="mx-auto max-w-md px-4 py-6 sm:py-10">
    <h2 className="font-heading font-extrabold text-2xl mb-2">{mode === "signup" ? "Create an account" : mode === "forgot" ? "Reset your password" : "Sign In"}</h2>
    <p className="text-sm text-muted-foreground mb-5">Sign in to upload, edit, and create collections.</p>
    <div className="space-y-2.5">
      <Button variant="outline" disabled={busy} onClick={() => social("google")} className="w-full h-11 gap-2.5 px-3 border-[#747775] bg-white text-[#1F1F1F] hover:bg-[#F2F2F2] hover:text-[#1F1F1F] [&_svg]:size-[18px]"><GoogleIcon />Continue with Google</Button>
      <Button variant="outline" disabled={busy} onClick={() => social("microsoft")} className="w-full h-11 [&_svg]:size-[18px]"><MicrosoftIcon />Continue with Microsoft</Button>
      <Button variant="outline" disabled={busy} onClick={() => social("lovable")} className="w-full h-11 [&_svg]:size-[18px]"><LovableMark />Continue with Lovable</Button>
      <Button variant="outline" disabled={busy} onClick={() => social("apple")} className="w-full h-11 bg-black text-white border-black hover:bg-black/90 hover:text-white font-sans text-[18px]">Continue with Apple</Button>
    </div>
    <div className="flex items-center gap-3 my-5 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or use email<span className="h-px flex-1 bg-border" /></div>
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-semibold">Email<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className={fieldClass} disabled={busy} /></label>
      {mode !== "forgot" && <label className="block text-sm font-semibold">Password<input type="password" required minLength={mode === "signup" ? 8 : undefined} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} className={fieldClass} disabled={busy} />{mode === "signup" && <span className="block text-xs text-muted-foreground mt-1">Use at least 8 characters.</span>}</label>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
      <Button type="submit" className="w-full h-11" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in with email"}</Button>
    </form>
    <div className="mt-3 flex flex-wrap justify-between gap-2">
      <Button variant="link" className="px-0 h-auto" disabled={busy} onClick={() => changeMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "Create an account" : "Back to sign in"}</Button>
      {mode === "signin" && <Button variant="link" className="px-0 h-auto" disabled={busy} onClick={() => changeMode("forgot")}>Forgot password?</Button>}
    </div>
  </main></div>;
}
