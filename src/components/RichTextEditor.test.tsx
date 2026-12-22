import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";
import RichTextEditor from "./RichTextEditor";

function ControlledEditor() {
  const [value, setValue] = useState("");
  return <RichTextEditor value={value} onChange={setValue} aria-label="Description" />;
}

it("adds Markdown formatting using the toolbar below the editor", () => {
  render(<ControlledEditor />);
  const textarea = screen.getByRole("textbox", { name: "Description" });
  fireEvent.click(screen.getByRole("button", { name: "Bold" }));
  expect(textarea).toHaveValue("**bold text**");
  expect(screen.getByRole("toolbar", { name: "Text formatting" })).toBeVisible();
});
