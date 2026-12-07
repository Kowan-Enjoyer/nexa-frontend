import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useObjectUrl } from "./object-url";

function Show({ blob }: { blob: Blob | null }) {
  return <span data-testid="url">{useObjectUrl(blob) ?? "none"}</span>;
}

let counter = 0;
const create = vi.fn(() => `blob:test/${++counter}`);
const revoke = vi.fn();

beforeEach(() => {
  counter = 0;
  create.mockClear();
  revoke.mockClear();
  vi.stubGlobal(
    "URL",
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useObjectUrl", () => {
  it("creates a URL after mounting and revokes it on unmount", () => {
    const blob = new Blob(["a"]);
    const { unmount } = render(<Show blob={blob} />);
    expect(screen.getByTestId("url")).toHaveTextContent("blob:test/1");
    expect(create).toHaveBeenCalledOnce();

    unmount();
    expect(revoke).toHaveBeenCalledWith("blob:test/1");
  });

  it("swaps URLs when the blob changes", () => {
    const { rerender } = render(<Show blob={new Blob(["a"])} />);
    act(() => rerender(<Show blob={new Blob(["b"])} />));
    expect(screen.getByTestId("url")).toHaveTextContent("blob:test/2");
    expect(revoke).toHaveBeenCalledWith("blob:test/1");
  });

  it("shares one URL between users of the same blob", () => {
    const blob = new Blob(["a"]);
    const { unmount } = render(
      <>
        <Show blob={blob} />
        <Show blob={blob} />
      </>,
    );
    expect(create).toHaveBeenCalledOnce();
    unmount();
    expect(revoke).toHaveBeenCalledOnce();
  });

  it("has no URL without a blob", () => {
    render(<Show blob={null} />);
    expect(screen.getByTestId("url")).toHaveTextContent("none");
    expect(create).not.toHaveBeenCalled();
  });
});
