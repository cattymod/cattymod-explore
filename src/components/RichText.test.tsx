import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import RichText from "./RichText";

it("renders common Markdown formatting and safe links", () => {
  render(<RichText>{'**Bold** and *italic* with `code` and [link](https://example.com)'}</RichText>);
  expect(screen.getByText("Bold").tagName).toBe("STRONG");
  expect(screen.getByText("italic").tagName).toBe("EM");
  expect(screen.getByText("code").tagName).toBe("CODE");
  expect(screen.getByRole("link", { name: "link" })).toHaveAttribute("href", "https://example.com/");
});

it("does not turn unsafe link protocols into clickable links", () => {
  render(<RichText>{'[bad](javascript:alert)'}</RichText>);
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.getByText("bad")).toBeInTheDocument();
});

it("renders fenced code blocks as inert text", () => {
  render(<RichText>{"```js\nalert('hello')\n```"}</RichText>);
  expect(screen.getByText("alert('hello')")).toHaveProperty("tagName", "CODE");
});
