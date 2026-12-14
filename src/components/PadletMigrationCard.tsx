import { ArrowUpRight, Pin, Upload, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";

const PadletMigrationCard = () => {
  const { user } = useAuth();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="group h-auto w-full flex-col items-start overflow-hidden rounded-lg bg-card p-0 text-left whitespace-normal">
          <div className="flex aspect-square w-full items-center justify-center bg-secondary text-primary">
            <Upload className="!h-12 !w-12" strokeWidth={1.5} />
          </div>
          <div className="w-full p-3">
            <span className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Pin size={12} /> Pinned
            </span>
            <h2 className="font-heading text-sm font-bold text-card-foreground">
              Migrate your projects from Padlet to CattyMod Community
            </h2>
            <span className="mt-3 flex items-center gap-1 text-xs font-semibold text-primary">
              Move your projects <ArrowUpRight size={14} />
            </span>
          </div>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pr-6 font-heading leading-normal">
            Move your projects from Padlet
          </DialogTitle>
          <DialogDescription>
            CattyMod Community used to be on Padlet. Bring your projects here so everyone can find and play them.
          </DialogDescription>
        </DialogHeader>

        <ol className="list-decimal space-y-4 pl-5 text-sm text-foreground">
          <li><strong>Sign up or sign in.</strong> Use your Google account to join CattyMod Community and choose a username.</li>
          <li><strong>Download your projects from Padlet.</strong> Open each of your old posts and save the attached .sb3 project file to your device.</li>
          <li><strong>Save your thumbnails.</strong> Edit your Padlet post to find its thumbnail. Right-click the image and choose “Save image as…” to save it. If you only see “Copy image,” paste it into an image editor and save it as a picture.</li>
          <li><strong>Share them here.</strong> Open Upload, select your downloaded project under CMP Files, add the project name, description and any extensions, then choose your saved thumbnail. You can also keep the default thumbnail.</li>
          <li><strong>Publish your project.</strong> Click “Share to CattyMod.” Repeat for each project you want to bring over.</li>
        </ol>

        <div className="flex flex-col gap-2">
          <Button asChild variant="outline">
            <a
              href="https://padlet.com/noahscratch493/cattymod"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Padlet <ExternalLink />
            </a>
          </Button>

          <Button asChild>
            <Link to={user ? "/upload" : "/auth"}>
              {user ? "Upload a project" : "Sign up / Sign in"}
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PadletMigrationCard;
