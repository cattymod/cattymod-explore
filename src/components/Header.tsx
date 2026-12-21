import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Upload, ScrollText, FolderHeart, LogIn, LogOut, User as UserIcon, ChevronDown, MessageCircle, Users, Settings } from "lucide-react";
import cattyIcon from "@/assets/cattymod.svg.asset.json";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { DEFAULT_AVATAR, getMyProfile, type Profile } from "@/lib/profiles";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const Header = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    const refreshProfile = () => {
      getMyProfile().then((p) => {
        if (!cancelled) setProfile(p);
      });
    };
    refreshProfile();
    window.addEventListener("profile-updated", refreshProfile);
    return () => {
      cancelled = true;
      window.removeEventListener("profile-updated", refreshProfile);
    };
  }, [user]);

  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border">
      <div className="container max-w-5xl mx-auto flex flex-wrap items-center gap-3 py-3 px-4">
        <Link to="/" className="flex items-center gap-3">
          <img src={cattyIcon.url} alt="CattyMod" className="w-9 h-9 object-contain" onError={(e) => {
            if (!e.currentTarget.src.endsWith("/favicon.svg")) e.currentTarget.src = "/favicon.svg";
          }} />
          <h1 className="font-heading font-extrabold text-xl text-primary">CattyMod Community</h1>
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <Link
            to="/community/game-jams"
            aria-label="Community"
            title="Community"
            className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <Users size={16} />
            <span className="hidden sm:inline">Community</span>
          </Link>
          <Link
            to="/chat"
            aria-label="Chat"
            title="Chat"
            className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <MessageCircle size={16} />
            <span className="hidden sm:inline">Chat</span>
          </Link>
          <Link
            to="/collections"
            className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <FolderHeart size={16} />
            <span className="hidden sm:inline">Collections</span>
          </Link>
          <a
            href="https://studio.cattymod.app/community-guidelines.html"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ScrollText size={16} />
            <span className="hidden sm:inline">Guidelines</span>
          </a>
          <Link
            to="/upload"
            className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:opacity-80 transition-opacity"
          >
            <Upload size={16} />
            <span className="hidden sm:inline">Upload</span>
          </Link>
          {user ? (
            <Popover>
              <PopoverTrigger asChild>
                <button className="flex items-center gap-1.5 text-sm font-semibold text-foreground hover:text-primary transition-colors">
                  <img
                    src={profile?.avatar_url || DEFAULT_AVATAR}
                    alt=""
                    className="w-6 h-6 rounded-full object-cover border border-border"
                  />
                  <span className="hidden sm:inline max-w-[120px] truncate">
                    {profile?.username ? `@${profile.username}` : "Account"}
                  </span>
                  <ChevronDown size={14} />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-48 p-1">
                {profile?.username && (
                  <Link
                    to={`/users/${profile.username}`}
                    className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-foreground hover:bg-secondary"
                  >
                    <UserIcon size={14} /> Profile
                  </Link>
                )}
                <Link to="/settings" className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-foreground hover:bg-secondary"><Settings size={14} /> Profile Settings</Link>
                <button
                  onClick={signOut}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-foreground hover:bg-secondary"
                >
                  <LogOut size={14} /> Sign Out
                </button>
              </PopoverContent>
            </Popover>
          ) : (
            <Link
              to="/auth"
              className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
            >
              <LogIn size={16} />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
