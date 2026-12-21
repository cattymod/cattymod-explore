import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";

import ProjectPage from "./pages/Project";
import Index from "./pages/Index.tsx";
import Upload from "./pages/Upload.tsx";
import Embed from "./pages/Embed.tsx";
import Auth from "./pages/Auth.tsx";
import Collections from "./pages/Collections.tsx";
import CollectionDetail from "./pages/CollectionDetail.tsx";
import Profile from "./pages/Profile.tsx";
import UsernamePrompt from "./components/UsernamePrompt";
import NotFound from "./pages/NotFound.tsx";
import Community from "./pages/Community";
import Chat from "./pages/Chat";
import AppearanceProvider from "./components/AppearanceProvider";
import ProfileSettings from "./pages/ProfileSettings";
import ParentUrlNotifier from "./components/ParentUrlNotifier";

const queryClient = new QueryClient();

const App = () => {
  useEffect(() => {
    window.parent?.postMessage({ action: "status", message: "Connected" }, "*");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter>
          <ParentUrlNotifier />
          <AuthProvider>
            <AppearanceProvider>
            <Toaster />
            <Sonner />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/projects/:id" element={<ProjectPage />} />
              <Route path="/projects" element={<Index />} />
              <Route path="/upload" element={<Upload />} />
              <Route path="/embed" element={<Embed />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/collections" element={<Collections />} />
              <Route path="/collections/:id" element={<CollectionDetail />} />
              <Route path="/settings" element={<ProfileSettings />} />
              <Route path="/users/:username" element={<Profile />} />
              <Route path="/community/:section" element={<Community />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <UsernamePrompt />
            </AppearanceProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
