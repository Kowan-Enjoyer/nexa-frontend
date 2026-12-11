import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api-client";
import { MB, UPLOAD_LIMITS } from "@/lib/files";
import { type UploadOptions, uploadFiles } from "@/lib/upload";

import { FileToolPage } from "./file-tool-page";
import type { FileToolConfig } from "./types";

vi.mock("@/lib/upload", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/upload")>()),
  uploadFiles: vi.fn(),
}));
const uploadMock = vi.mocked(uploadFiles);

const config: FileToolConfig = {
  rules: {
    accept: { "application/pdf": [".pdf"] },
    what: "a PDF",
    minFiles: 2,
    ...UPLOAD_LIMITS,
  },
  endpoint: "/api/test/merge",
  outputFilename: "nexa-merged.pdf",
  preview: "icon",
  actionLabel: "Merge PDFs",
  hint: "PDF only",
};

const pdf = (name: string, size = 1000) => {
  const file = new File(["%PDF-"], name, { type: "application/pdf" });
  Object.defineProperty(file, "size", { value: size });
  return file;
};

let urls = 0;
const revoke = vi.fn();

beforeEach(() => {
  uploadMock.mockReset();
  revoke.mockClear();
  urls = 0;
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: () => `blob:test/${++urls}`,
      revokeObjectURL: revoke,
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

function setup(overrides: Partial<FileToolConfig> = {}) {
  const user = userEvent.setup({ applyAccept: false });
  render(<FileToolPage config={{ ...config, ...overrides }} />);
  const input = screen.getByTestId("file-input");
  return {
    user,
    pick: (...files: File[]) => user.upload(input, files),
    names: () =>
      within(screen.getByRole("list", { name: "Files, in order" }))
        .getAllByRole("listitem")
        .map((item) => item.querySelector("[title]")?.getAttribute("title")),
  };
}

describe("FileToolPage", () => {
  it("lists picked files in order and needs enough of them", async () => {
    const { pick, names } = setup();
    expect(
      screen.queryByRole("button", { name: "Merge PDFs" }),
    ).not.toBeInTheDocument();

    await pick(pdf("one.pdf"));
    expect(names()).toEqual(["one.pdf"]);
    expect(screen.getByRole("button", { name: "Merge PDFs" })).toBeDisabled();
    expect(screen.getByText(/add at least 2 files/i)).toBeVisible();

    await pick(pdf("two.pdf", 2 * MB));
    expect(names()).toEqual(["one.pdf", "two.pdf"]);
    expect(screen.getByRole("button", { name: "Merge PDFs" })).toBeEnabled();
    expect(screen.getByText("2 files · 2.0 MB")).toBeVisible();
  });

  it("explains which files were left out", async () => {
    const { pick, names } = setup();
    await pick(
      pdf("ok.pdf"),
      new File(["x"], "notes.txt", { type: "text/plain" }),
      pdf("huge.pdf", 21 * MB),
    );
    expect(names()).toEqual(["ok.pdf"]);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("notes.txt isn't a PDF.");
    expect(alert).toHaveTextContent("huge.pdf is larger than 20 MB.");
  });

  it("reorders and removes with the buttons", async () => {
    const { user, pick, names } = setup();
    await pick(pdf("a.pdf"), pdf("b.pdf"), pdf("c.pdf"));

    expect(
      screen.getByRole("button", { name: "Move a.pdf up" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Move c.pdf down" }),
    ).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Move c.pdf up" }));
    expect(names()).toEqual(["a.pdf", "c.pdf", "b.pdf"]);
    await user.click(screen.getByRole("button", { name: "Move a.pdf down" }));
    expect(names()).toEqual(["c.pdf", "a.pdf", "b.pdf"]);
    await user.click(screen.getByRole("button", { name: "Remove a.pdf" }));
    expect(names()).toEqual(["c.pdf", "b.pdf"]);
  });

  it("uploads in the chosen order, shows progress, then offers the download", async () => {
    let options: UploadOptions = {};
    let finish: (blob: Blob) => void = () => {};
    uploadMock.mockImplementation((_path, _files, opts) => {
      options = opts ?? {};
      return new Promise((resolve) => (finish = resolve));
    });
    const { user, pick } = setup();
    await pick(pdf("a.pdf"), pdf("b.pdf"));
    await user.click(screen.getByRole("button", { name: "Move b.pdf up" }));
    await user.click(screen.getByRole("button", { name: "Merge PDFs" }));

    expect(uploadMock).toHaveBeenCalledWith(
      "/api/test/merge",
      [
        expect.objectContaining({ name: "b.pdf" }),
        expect.objectContaining({ name: "a.pdf" }),
      ],
      expect.anything(),
    );
    expect(screen.getByText("Uploading…")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Move a.pdf up" }),
    ).toBeDisabled();

    await vi.waitFor(() => options.onProgress?.(0.4));
    expect(await screen.findByText("40%")).toBeVisible();
    await vi.waitFor(() => options.onUploaded?.());
    expect(await screen.findByText("Processing…")).toBeVisible();

    finish(new Blob(["%PDF-1.7"], { type: "application/pdf" }));
    const link = await screen.findByRole("link", { name: "Download" });
    expect(link).toHaveAttribute("download", "nexa-merged.pdf");
    expect(link).toHaveAttribute("href", "blob:test/1");
    await vi.waitFor(() => expect(link).toHaveFocus());

    await user.click(screen.getByRole("button", { name: "Start over" }));
    expect(revoke).toHaveBeenCalledWith("blob:test/1");
    expect(screen.getByRole("button", { name: "Choose files" })).toBeVisible();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("shows the server's message and retries with the same files", async () => {
    uploadMock
      .mockRejectedValueOnce(
        new ApiError(
          422,
          "pdf_encrypted",
          "File 2 (b.pdf) is password-protected.",
        ),
      )
      .mockResolvedValueOnce(new Blob(["%PDF-1.7"]));
    const { user, pick } = setup();
    await pick(pdf("a.pdf"), pdf("b.pdf"));
    await user.click(screen.getByRole("button", { name: "Merge PDFs" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "File 2 (b.pdf) is password-protected.",
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: "Download" })).toBeVisible();
    expect(uploadMock).toHaveBeenCalledTimes(2);
  });

  it("explains rate limits with the wait time", async () => {
    uploadMock.mockRejectedValue(
      new ApiError(429, "rate_limited", "Too many requests.", 7),
    );
    const { user, pick } = setup();
    await pick(pdf("a.pdf"), pdf("b.pdf"));
    await user.click(screen.getByRole("button", { name: "Merge PDFs" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many uploads. Try again in 7 s.",
    );
  });

  it("cancels an upload without showing an error", async () => {
    uploadMock.mockImplementation(
      (_path, _files, opts) =>
        new Promise((_resolve, reject) =>
          opts?.signal?.addEventListener("abort", () =>
            reject(new DOMException("cancelled", "AbortError")),
          ),
        ),
    );
    const { user, pick, names } = setup();
    await pick(pdf("a.pdf"), pdf("b.pdf"));
    await user.click(screen.getByRole("button", { name: "Merge PDFs" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(
      await screen.findByRole("button", { name: "Merge PDFs" }),
    ).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(names()).toEqual(["a.pdf", "b.pdf"]);
  });

  it("shows image previews and frees them when a file is removed", async () => {
    const { user, pick } = setup({
      rules: {
        ...config.rules,
        accept: { "image/png": [".png"] },
        what: "a PNG image",
        minFiles: 1,
      },
      preview: "image",
    });
    await pick(new File(["png"], "photo.png", { type: "image/png" }));
    const list = screen.getByRole("list", { name: "Files, in order" });
    expect(list.querySelector("img")).toHaveAttribute("src", "blob:test/1");

    await user.click(screen.getByRole("button", { name: "Remove photo.png" }));
    expect(revoke).toHaveBeenCalledWith("blob:test/1");
  });
});
