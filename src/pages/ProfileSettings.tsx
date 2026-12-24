import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_AVATAR, getMyProfile, updateMyProfile, setUsername, validateUsername, uploadAvatar, type Profile } from "@/lib/profiles";
import { toast } from "sonner";
import RichTextEditor from "@/components/RichTextEditor";

function SettingsForm({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [username, setName] = useState(profile.username ?? "");
  const [displayName, setDisplayName] = useState(profile.display_name ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [step, setStep] = useState(0);
  const [confirmation, setConfirmation] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["my-settings"] });
  const save = useMutation({
    mutationFn: async () => {
      const name = username.trim();
      const validation = validateUsername(name);
      if (validation) throw new Error(validation);
      if (name !== profile.username) await setUsername(name);
      await updateMyProfile({ display_name: displayName.trim(), bio: bio.trim() });
    },
    onSuccess: () => { setError(""); refresh(); toast.success("Profile settings saved"); },
    onError: (e: Error) => setError(e.message.includes("duplicate") ? "That username is already taken." : e.message),
  });
  const appearance = useMutation({
    mutationFn: (theme: "light" | "dark") => updateMyProfile({ theme }),
    onSuccess: () => { refresh(); toast.success("Appearance saved"); },
    onError: () => toast.error("Couldn't save appearance. Please try again."),
  });
  const accentColor = useMutation({
    mutationFn: (enabled: boolean) => updateMyProfile({ accent_color: enabled }),
    onSuccess: () => { refresh(); toast.success("Accent color saved"); },
    onError: () => toast.error("Couldn't save accent color. Please try again."),
  });
  const avatar = useMutation({
    mutationFn: async (file: File) => { await updateMyProfile({ avatar_url: await uploadAvatar(file) }); },
    onSuccess: () => { refresh(); toast.success("Profile picture saved"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const deletion = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("delete-community-account", { body: { confirmation } });
      if (error) {
        const details = await error.context?.json?.().catch(() => null);
        throw new Error(details?.error ?? "Couldn't finish deleting your account. Please try again.");
      }
      if (!data?.deleted) throw new Error("Couldn't finish deleting your account. Please try again.");
    },
    onSuccess: () => { setStep(0); setDeleted(true); queryClient.clear(); },
    onError: (e: Error) => setError(e.message),
  });
  const logout = async () => { await supabase.auth.signOut({ scope: "local" }); navigate("/", { replace: true }); };
  if (deleted) return <div className="rounded-xl border border-border bg-card p-8 text-center"><h1 className="text-3xl font-extrabold">Come back soon!</h1><p className="my-4 text-muted-foreground">Your CattyMod Community account and content have been deleted. CattyMod Studio is unchanged.</p><Button onClick={logout}>Logout</Button></div>;
  const inputClass = "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-foreground";
  return <>
    <h1 className="text-2xl font-extrabold mb-6">Profile Settings</h1>
    <section className="rounded-xl border border-border bg-card p-5 mb-5">
      <h2 className="font-bold text-lg mb-3">Appearance</h2>
      <div className="flex gap-3">{(["light", "dark"] as const).map(theme => <Button key={theme} variant={profile.theme === theme ? "default" : "outline"} aria-pressed={profile.theme === theme} disabled={appearance.isPending} onClick={() => appearance.mutate(theme)}>{theme === "light" ? "Light mode" : "Dark mode"}</Button>)}</div>
      <p className="text-sm text-muted-foreground mt-3">Your choice follows your Community account.</p>
      <div className="mt-4 flex items-center justify-between gap-4">
        <div>
          <label htmlFor="accent-color" className="font-semibold">Accent Color</label>
          <p className="text-sm text-muted-foreground">Use a more vibrant color palette throughout the Community.</p>
        </div>
        <Switch id="accent-color" checked={profile.accent_color ?? false} disabled={accentColor.isPending} onCheckedChange={enabled => accentColor.mutate(enabled)} aria-label="Accent Color" />
      </div>
    </section>
    <form onSubmit={e => { e.preventDefault(); save.mutate(); }} className="rounded-xl border border-border bg-card p-5 space-y-4">
      <h2 className="font-bold text-lg">Your profile</h2>
      <div className="flex items-center gap-4"><img src={profile.avatar_url || DEFAULT_AVATAR} alt="Your profile picture" className="w-16 h-16 rounded-full object-cover" /><label className="text-sm font-semibold">Change profile picture<input type="file" accept="image/*" className="block mt-2 max-w-full text-xs" disabled={avatar.isPending} onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) avatar.mutate(file); }} /></label></div>
      <label className="block text-sm font-semibold">Username<input className={inputClass} value={username} onChange={e => setName(e.target.value)} minLength={3} maxLength={20} required pattern="[A-Za-z0-9_-]{3,20}" /></label>
      <p className="text-xs text-muted-foreground">3–20 letters, numbers, underscores or hyphens. Changing your username makes your old username available to others and changes your profile link.</p>
      {/* <label className="block text-sm font-semibold">Display name<input className={inputClass} maxLength={80} value={displayName} onChange={e => setDisplayName(e.target.value)} /></label> */}
      <div className="block text-sm font-semibold"><span>Bio</span><RichTextEditor className="mt-1" maxLength={500} value={bio} onChange={setBio} aria-label="Profile description" /></div>
      {error && !step && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={save.isPending || avatar.isPending}>{save.isPending ? "Saving…" : "Save profile settings"}</Button>
      {profile.username && <Link to={`/users/${profile.username}`} className="ml-4 text-sm text-primary">View profile</Link>}
    </form>
    <section className="rounded-xl border border-destructive/40 bg-card p-5 mt-6"><h2 className="font-bold text-lg">Delete account</h2><p className="text-sm text-muted-foreground my-3">This permanently removes your CattyMod Community account, projects, collections, chat messages, comments, posts, follows, uploaded files and everything you created here. It does not delete anything in CattyMod Studio.</p><Button variant="outline" className="text-destructive" onClick={() => { setError(""); setConfirmation(""); setStep(1); }}>Delete my Community account</Button></section>
    <AlertDialog open={step > 0} onOpenChange={open => { if (!open && !deletion.isPending) setStep(0); }}>
      <AlertDialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg rounded-xl">
        <AlertDialogTitle>{step === 1 ? "Would you like to stay?" : "Permanently delete your Community account?"}</AlertDialogTitle>
        <AlertDialogDescription>{step === 1 ? "You can keep your account and all your creations. If you continue, your projects, collections, chat messages, comments, posts and uploaded files will be lost forever, including contributions to other collections. Only CattyMod Community is affected, not CattyMod Studio." : "This cannot be undone. Your account and everything you created on CattyMod Community will be permanently removed. CattyMod Studio will not be affected. Type DELETE to confirm."}</AlertDialogDescription>
        {step === 2 && <label className="text-sm">Type DELETE<input className={inputClass} value={confirmation} onChange={e => setConfirmation(e.target.value)} disabled={deletion.isPending} autoComplete="off" /></label>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter><AlertDialogCancel disabled={deletion.isPending}>Keep my account</AlertDialogCancel>{step === 1 ? <Button variant="outline" onClick={() => setStep(2)}>Continue to deletion</Button> : <Button variant="destructive" disabled={confirmation !== "DELETE" || deletion.isPending} onClick={() => deletion.mutate()}>{deletion.isPending ? "Deleting…" : "Permanently delete account"}</Button>}</AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}

export default function ProfileSettings() {
  const { user, loading } = useAuth();
  const profile = useQuery({ queryKey: ["my-settings", user?.id], queryFn: getMyProfile, enabled: !!user });
  return <div className="min-h-screen bg-background"><Header /><main className="max-w-2xl mx-auto px-4 py-8">{loading ? <p>Loading settings…</p> : !user ? <div><h1 className="text-2xl font-bold">Profile Settings</h1><p className="my-4">Sign in to change your profile settings.</p><Link to="/auth" className="text-primary">Sign In</Link></div> : profile.isPending ? <p>Loading settings…</p> : profile.isError || !profile.data ? <p role="alert">Couldn't load your settings. Please refresh and try again.</p> : <SettingsForm profile={profile.data} />}</main></div>;
}
