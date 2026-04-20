import { Link, useNavigate } from "react-router-dom";
import { Upload, ScrollText, FolderHeart, LogIn, LogOut } from "lucide-react";
import cattyIcon from "@/assets/cattymod-icon.png";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Header = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border">
      <div className="container max-w-5xl mx-auto flex items-center gap-3 py-3 px-4">
        <Link to="/" className="flex items-center gap-3">
          <img src={cattyIcon} alt="CattyMod" className="w-9 h-9" />
          <h1 className="font-heading font-extrabold text-xl text-primary">CattyMod Community</h1>
        </Link>
        <div className="ml-auto flex items-center gap-4">
          <Link
            to="/collections"
            className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <FolderHeart size={16} />
            <span className="hidden sm:inline">Collections</span>
          </Link>
          <Link
            to="/guidelines"
            className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ScrollText size={16} />
            <span className="hidden sm:inline">Guidelines</span>
          </Link>
          <Link
            to="/upload"
            className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:opacity-80 transition-opacity"
          >
            <Upload size={16} />
            <span className="hidden sm:inline">Upload</span>
          </Link>
          {user ? (
            <button
              onClick={signOut}
              className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
              aria-label="Sign out"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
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
