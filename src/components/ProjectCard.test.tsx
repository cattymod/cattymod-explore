import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import ProjectCard from "./ProjectCard";

vi.mock("./ProjectDetailModal", () => ({ default: () => null }));

afterEach(() => vi.restoreAllMocks());

it("labels ownerless projects as Guest without a profile link", () => {
  render(
    <MemoryRouter>
      <ProjectCard
        project={{
          id: "guest-project", name: "Guest project", description: "", extensions: "",
          thumbnail_url: "/default-thumbnail.png", likes: 0, likedByUser: false,
          created_at: "2026-12-20", sb3_url: "https://example.com/project.cmp",
          sb3_filename: "project.cmp", owner_id: null,
        }}
        onToggleLike={() => {}}
      />
    </MemoryRouter>,
  );
  expect(screen.getByText("By Guest")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "By Guest" })).not.toBeInTheDocument();
});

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

it("downloads a Jr project when its thumbnail is clicked", () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(
    <MemoryRouter>
      <ProjectCard
        project={{
          id: "jr-project", name: "Jr project", description: "", extensions: "",
          thumbnail_url: "/default-thumbnail.png", likes: 0, likedByUser: false,
          created_at: "2026-12-14", sb3_url: "https://example.com/project.sjr?version=2",
          sb3_filename: "project.sjr", category: "jr",
        }}
        onToggleLike={() => {}}
      />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("img", { name: "Jr project" }));
  expect(click).toHaveBeenCalledOnce();
  expect(click.mock.contexts[0]).toMatchObject({
    href: "https://example.com/project.sjr?version=2&download=project.sjr",
    download: "project.sjr",
  });
});
