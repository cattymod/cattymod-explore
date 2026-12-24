import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
const { invoke, updateMyProfile } = vi.hoisted(() => ({ invoke: vi.fn(), updateMyProfile: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "test-user" }, loading: false }) }));
vi.mock("@/components/Header", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/lib/profiles", () => ({ DEFAULT_AVATAR: "/default-thumbnail.png", getMyProfile: async () => ({ id: "test-profile", username: "TestUser", theme: "light", accent_color: false }), updateMyProfile, validateUsername: () => null }));
import ProfileSettings from "./ProfileSettings";
beforeEach(() => vi.clearAllMocks());
function openSettings() { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><ProfileSettings /></MemoryRouter></QueryClientProvider>); }
it("requires two confirmations and DELETE before invoking self deletion", async () => {
  invoke.mockResolvedValue({ data: { deleted: true }, error: null });
  openSettings();
  fireEvent.click(await screen.findByRole("button", { name: "Delete my Community account" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue to deletion" }));
  expect(screen.getByRole("button", { name: "Permanently delete account" })).toBeDisabled();
  expect(invoke).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Type DELETE"), { target: { value: "DELETE" } });
  fireEvent.click(screen.getByRole("button", { name: "Permanently delete account" }));
  await screen.findByRole("heading", { name: "Come back soon!" });
  expect(invoke).toHaveBeenCalledWith("delete-community-account", { body: { confirmation: "DELETE" } });
  expect(screen.getByRole("button", { name: "Logout" })).toBeVisible();
});
it("cancelling keeps the account and never invokes deletion", async () => {
  openSettings();
  fireEvent.click(await screen.findByRole("button", { name: "Delete my Community account" }));
  fireEvent.click(screen.getByRole("button", { name: "Keep my account" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  expect(invoke).not.toHaveBeenCalled();
});
it("keeps Accent Color off by default and saves when enabled", async () => {
  openSettings();
  const switchControl = await screen.findByRole("switch", { name: "Accent Color" });
  expect(switchControl).toHaveAttribute("aria-checked", "false");
  fireEvent.click(switchControl);
  await waitFor(() => expect(updateMyProfile).toHaveBeenCalledWith({ accent_color: true }));
});
