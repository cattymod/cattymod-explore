import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BrowserRouter, Link } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import ParentUrlNotifier from "./ParentUrlNotifier";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

it("notifies CattyMod of the full URL on initial page load", () => {
  window.history.replaceState(null, "", "/collections?sort=latest#projects");
  const post = vi.spyOn(window.parent, "postMessage");
  render(<BrowserRouter><ParentUrlNotifier /></BrowserRouter>);
  expect(post).toHaveBeenCalledWith(
    { url: window.location.href }, "https://cattymod.app",
  );
});

it.each(["/upload", "/?category=jr", "/#projects"])(
  "notifies CattyMod when navigation changes the URL to %s",
  (destination) => {
    const post = vi.spyOn(window.parent, "postMessage");
    render(
      <BrowserRouter>
        <ParentUrlNotifier />
        <Link to={destination}>Navigate</Link>
      </BrowserRouter>,
    );
    post.mockClear();
    fireEvent.click(screen.getByRole("link", { name: /^Navigate$/ }));
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      { url: window.location.href }, "https://cattymod.app",
    );
  },
);