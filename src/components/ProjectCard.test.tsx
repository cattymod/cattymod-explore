import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import ProjectCard from "./ProjectCard";

vi.mock("./ProjectDetailModal", () => ({ default: () => null }));

afterEach(() => vi.restoreAllMocks());

it("opens CattyMod with the encoded project_url parameter", () => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  const url = "https://example.com/My Project.cmp?download=1&version=2";
  render(
    <MemoryRouter>
      <ProjectCard
        project={{
          id: "project", name: "Test project", description: "", extensions: "",
          thumbnail_url: "/default-thumbnail.png", likes: 0, likedByUser: false,
          created_at: "2026-12-14", sb3_url: url, sb3_filename: "My Project.cmp",
        }}
        onToggleLike={() => {}}
      />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("img", { name: "Test project" }));
  expect(open).toHaveBeenCalledWith(
    `https://studio.cattymod.app/?project_url=${encodeURIComponent(url)}`,
    "_blank",
  );
});