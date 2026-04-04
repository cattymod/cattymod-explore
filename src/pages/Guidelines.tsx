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
            When commenting on others' projects, say something helpful. Think about what you would want to hear if it were your project.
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
