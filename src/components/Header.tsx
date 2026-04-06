import { Link } from "react-router-dom";
import { Upload, ScrollText, LogIn, LogOut, User } from "lucide-react";
import cattyIcon from "@/assets/cattymod-icon.png";
import { useAuth } from "@/hooks/useAuth";

const Header = () => {
  const { user, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border">
      <div className="container max-w-5xl mx-auto flex items-center gap-3 py-3 px-4">
        <Link to="/" className="flex items-center gap-3">
          <img src={cattyIcon} alt="CattyMod" className="w-9 h-9" />
          <h1 className="font-heading font-extrabold text-xl text-primary">CattyMod Community</h1>
        </Link>
        <div className="ml-auto flex items-center gap-4">
          <Link to="/guidelines" className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors">
            <ScrollText size={16} />
            Guidelines
          </Link>
          <Link to="/upload" className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:opacity-80 transition-opacity">
            <Upload size={16} />
            Upload
          </Link>
          {user ? (
            <div className="flex items-center gap-3">
              <Link to={`/profile/${user.id}`} className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors">
                <User size={16} />
                Profile
              </Link>
              <button
                onClick={() => signOut()}
                className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
              >
                <LogOut size={16} />
                Log Out
              </button>
            </div>
          ) : (
            <Link to="/auth" className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary transition-colors">
              <LogIn size={16} />
              Log In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
