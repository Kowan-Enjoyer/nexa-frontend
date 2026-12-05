import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "@/app/page";
import { tools } from "@/lib/tools";

describe("Home page", () => {
  it("lists every tool from the registry", () => {
    render(<Home />);

    const list = screen.getByRole("list");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(tools.length);
    for (const tool of tools) {
      expect(
        screen.getByRole("heading", { level: 2, name: tool.name }),
      ).toBeInTheDocument();
    }
  });

  it("links live tools and disables the rest", () => {
    render(<Home />);

    for (const tool of tools) {
      const link = screen.queryByRole("link", { name: new RegExp(tool.name) });
      if (tool.status === "live") {
        expect(link).toHaveAttribute("href", tool.href);
      } else {
        expect(link).toBeNull();
      }
    }
    const soon = tools.filter((tool) => tool.status === "soon").length;
    expect(screen.queryAllByText("Coming soon")).toHaveLength(soon);
  });
});
