import Header from "@/components/Header";
import { ExternalLink } from "lucide-react";

const Guidelines = () => (
  <div className="min-h-screen bg-background">
    <Header />
    <main className="container max-w-3xl mx-auto px-4 py-10">
      <h1 className="font-heading font-extrabold text-2xl text-foreground mb-6">Community Guidelines</h1>

      <div className="prose prose-sm max-w-none text-foreground space-y-4">
        <p className="text-muted-foreground">
          CattyMod is a friendly and creative community. We follow the same community guidelines as Scratch to keep things safe and fun for everyone.
        </p>

        <div className="bg-card border border-border rounded-lg p-5 space-y-3">
          <h2 className="font-heading font-bold text-lg text-foreground">Be respectful.</h2>
          <p className="text-sm text-muted-foreground">
            When sharing projects or interacting with the community, please be respectful to others. Do not post anything that is mean, hurtful, or disrespectful.
          </p>

          <h2 className="font-heading font-bold text-lg text-foreground">Be constructive.</h2>
          <p className="text-sm text-muted-foreground">
            You should press love on other people's projects to support them!
          </p>

          <h2 className="font-heading font-bold text-lg text-foreground">Share.</h2>
          <p className="text-sm text-muted-foreground">
            You are free to remix projects, ideas, and images — as long as you give proper credit. Remember, sharing means others can use your work too.
          </p>

          <h2 className="font-heading font-bold text-lg text-foreground">Keep personal info private.</h2>
          <p className="text-sm text-muted-foreground">
            For safety reasons, please don't share personal information such as your real name, phone number, address, email, or links to social media accounts.
          </p>

          <h2 className="font-heading font-bold text-lg text-foreground">Be honest.</h2>
          <p className="text-sm text-muted-foreground">
            Don't pretend to be someone you're not, and don't try to trick or scam others. Don't impersonate other users or claim credit for work you didn't do.
          </p>

          <h2 className="font-heading font-bold text-lg text-foreground">Help keep the site friendly.</h2>
          <p className="text-sm text-muted-foreground">
            If you think something is inappropriate or breaks these guidelines, please report it. Don't respond to inappropriate content — just report it and move on.
          </p>
        </div>

        <div className="bg-card border border-border rounded-lg p-5 space-y-3 mt-4">
          <h2 className="font-heading font-bold text-lg text-foreground">CattyMod Additional Rules</h2>
          {[
            "Don't publish empty or unfinished projects (such as blank screens or test uploads).",
            "Don't publish edits or copies of CattyMod error or system projects.",
            "Don't publish projects that promote hate, harassment, or discrimination.",
            "Don't publish projects mainly made to ask for likes or follows.",
            "Don't spam the same or very similar projects repeatedly.",
            "Don't upload clickbait or misleading titles, thumbnails, or descriptions.",
            "Don't reupload someone else's project without meaningful changes or credit.",
            "Don't flood the Explore page with low-effort projects.",
            "Don't upload projects that are only advertisements or self-promotion without real content.",
            "Don't abuse bugs, glitches, or exploits in CattyMod.",
            "Don't upload anything copyrighted (music, images, characters, or other assets you don't have permission to use). However, you may use: content you created yourself, content with permission or a free license (with credit), and built-in assets like Dango, the default sprite.",
          ].map((rule, i) => (
            <p key={i} className="text-sm text-muted-foreground">• {rule}</p>
          ))}
        </div>

        <p className="text-sm text-muted-foreground">
          These guidelines are based on Scratch's Community Guidelines. You can read the full version here:
        </p>
        <a
          href="https://scratch.mit.edu/community_guidelines"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:opacity-80 transition-opacity"
        >
          <ExternalLink size={14} />
          Scratch Community Guidelines
        </a>
      </div>
    </main>
  </div>
);

export default Guidelines;
