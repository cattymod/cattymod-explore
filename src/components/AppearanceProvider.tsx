import { useEffect, useState, type ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { useAuth } from "@/hooks/useAuth";
import { getMyProfile } from "@/lib/profiles";

export default function AppearanceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [accentColor, setAccentColor] = useState(false);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (!user) { setTheme("light"); setAccentColor(false); return; }
      const profile = await getMyProfile();
      if (active) {
        setTheme(profile?.theme === "dark" ? "dark" : "light");
        setAccentColor(profile?.accent_color === true);
      }
    };
    refresh().catch(() => {});
    const listener = () => { refresh().catch(() => {}); };
    window.addEventListener("profile-updated", listener);
    return () => { active = false; window.removeEventListener("profile-updated", listener); };
  }, [user]);
  useEffect(() => {
    document.documentElement.classList.toggle("accent-color", accentColor);
  }, [accentColor]);
  return <ThemeProvider attribute="class" forcedTheme={theme} defaultTheme="light" enableSystem={false} disableTransitionOnChange>{children}</ThemeProvider>;
}
