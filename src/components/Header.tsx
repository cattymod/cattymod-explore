import cattyIcon from "@/assets/cattymod-icon.png";

const Header = () => (
  <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border">
    <div className="container max-w-5xl mx-auto flex items-center gap-3 py-3 px-4">
      <img src={cattyIcon} alt="CattyMod" className="w-9 h-9" />
      <h1 className="font-heading font-extrabold text-xl text-primary">CattyMod Community</h1>
    </div>
  </header>
);

export default Header;
