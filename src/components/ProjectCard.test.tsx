import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import ProjectCard from "./ProjectCard";

afterEach(() => vi.restoreAllMocks());

it("labels ownerless projects as Guest without a profile link", () => {
  render(
    <MemoryRouter>
      <ProjectCard
        project={{
          id: "guest-project", name: "Guest project", description: "", extensions: "",
          thumbnail_url: "/default-thumbnail.png", likes: 0,
          reaction: null, reactionCounts: { "❤️": 0, "👍": 0, "🎉": 0, "🤣": 0 }, views: 0,
          created_at: "2026-12-20", sb3_url: "https://example.com/project.cmp",
          sb3_filename: "project.cmp", owner_id: null,
        }}
        onReact={() => {}}
      />
    </MemoryRouter>,
  );
  expect(screen.getByText("By Guest")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "By Guest" })).not.toBeInTheDocument();
});

it("links the project thumbnail and description to its project page", () => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  render(
    <MemoryRouter>
      <ProjectCard
        project={{
          id: "project", name: "Test project", description: "", extensions: "",
          thumbnail_url: "/default-thumbnail.png", likes: 0,
          reaction: null, reactionCounts: { "❤️": 0, "👍": 0, "🎉": 0, "🤣": 0 }, views: 0,
          created_at: "2026-12-14", sb3_url: "https://example.com/project.cmp", sb3_filename: "project.cmp",
        }}
        onReact={() => {}}
      />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("img", { name: "Test project" }));
  expect(open).not.toHaveBeenCalled();
  expect(screen.getByRole("img", { name: "Test project" }).closest("a")).toHaveAttribute("href", "/projects/project");
  expect(screen.getByText("Test project").closest("a")).toHaveAttribute("href", "/projects/project");
});

it("routes Jr project thumbnails to their project page", () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(
    <MemoryRouter>
      <ProjectCard
        project={{
          id: "jr-project", name: "Jr project", description: "", extensions: "",
          thumbnail_url: "/default-thumbnail.png", likes: 0,
          reaction: null, reactionCounts: { "❤️": 0, "👍": 0, "🎉": 0, "🤣": 0 }, views: 0,
          created_at: "2026-12-14", sb3_url: "https://example.com/project.sjr?version=2",
          sb3_filename: "project.sjr", category: "jr",
        }}
        onReact={() => {}}
      />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("img", { name: "Jr project" }));
  expect(click).not.toHaveBeenCalled();
  expect(screen.getByRole("img", { name: "Jr project" }).closest("a")).toHaveAttribute("href", "/projects/jr-project");
});

it("offers the supported reactions and reports selections", async () => {
  const onReact = vi.fn();
  render(
    <MemoryRouter>
      <ProjectCard
        project={{
          id: "project", name: "Test project", description: "", extensions: "",
          thumbnail_url: "/default-thumbnail.png", likes: 0,
          reaction: null, reactionCounts: { "❤️": 0, "👍": 0, "🎉": 0, "🤣": 0 }, views: 0,
          created_at: "2026-12-14", sb3_url: "https://example.com/project.cmp", sb3_filename: "project.cmp",
        }}
        onReact={onReact}
      />
    </MemoryRouter>,
  );

  for (const reaction of ["❤️", "👍", "🎉", "🤣"]) {
    expect(screen.getByRole("button", { name: `Add ${reaction} reaction` })).toBeInTheDocument();
  }
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add 👍 reaction" })));
  expect(onReact).toHaveBeenCalledWith("project", "👍");
});
