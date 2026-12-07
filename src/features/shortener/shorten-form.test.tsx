import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api-client";

import { createShortLink } from "./api";
import { ShortenForm } from "./shorten-form";

vi.mock("./api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./api")>()),
  createShortLink: vi.fn(),
}));

const createMock = vi.mocked(createShortLink);

const link = {
  code: "aB3xK9q",
  short_url: "http://localhost:8080/aB3xK9q",
  url: "https://example.com/",
};

beforeEach(() => {
  createMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function submit(text: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Long URL"), text);
  await user.click(screen.getByRole("button", { name: "Shorten" }));
  return user;
}

describe("ShortenForm", () => {
  it("adds https:// and shows the short link", async () => {
    createMock.mockResolvedValue(link);
    render(<ShortenForm />);

    await submit("example.com");

    expect(createMock).toHaveBeenCalledWith("https://example.com", undefined);
    expect(await screen.findByLabelText("Short link")).toHaveValue(
      link.short_url,
    );
    expect(screen.getByRole("button", { name: "Copy" })).toHaveFocus();
    expect(screen.getByText(/goes to https:\/\/example\.com/i)).toBeVisible();
  });

  it("blocks javascript: URLs without calling the backend", async () => {
    render(<ShortenForm />);

    await submit("javascript:alert(1)");

    expect(screen.getByRole("alert")).toHaveTextContent(/only http/i);
    expect(screen.getByLabelText("Long URL")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(createMock).not.toHaveBeenCalled();
  });

  it("shows the backend's message when it rejects the URL", async () => {
    createMock.mockRejectedValue(
      new ApiError(
        400,
        "invalid_url",
        "Links to local or private network addresses can't be shortened.",
      ),
    );
    render(<ShortenForm />);

    await submit("192.168.1.1");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /private network/i,
    );
  });

  it("tells the user how long to wait when rate-limited", async () => {
    createMock.mockRejectedValue(
      new ApiError(429, "rate_limited", "Too many requests.", 5),
    );
    render(<ShortenForm />);

    await submit("example.com");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many links. Try again in 5 s.",
    );
  });

  it("copies the link, and falls back to selecting it", async () => {
    createMock.mockResolvedValue(link);
    render(<ShortenForm />);
    const user = await submit("example.com");
    const copyButton = await screen.findByRole("button", { name: "Copy" });

    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(navigator, "clipboard", "get").mockReturnValue({
      writeText,
    } as unknown as Clipboard);
    await user.click(copyButton);
    expect(writeText).toHaveBeenCalledWith(link.short_url);
    expect(screen.getByRole("button", { name: "Copied" })).toBeVisible();

    vi.spyOn(navigator, "clipboard", "get").mockReturnValue(
      undefined as unknown as Clipboard,
    );
    await user.click(screen.getByRole("button", { name: "Copied" }));
    const field = screen.getByLabelText<HTMLInputElement>("Short link");
    expect(field.selectionStart).toBe(0);
    expect(field.selectionEnd).toBe(link.short_url.length);
  });

  it("sends a custom ending and shows the link that uses it", async () => {
    createMock.mockResolvedValue({
      ...link,
      code: "summer-sale",
      short_url: "http://api.test/summer-sale",
    });
    render(<ShortenForm />);
    const user = userEvent.setup();

    expect(screen.getByText("api.test/")).toBeVisible();
    await user.type(screen.getByLabelText(/custom ending/i), " summer-sale ");
    await submit("example.com");

    expect(createMock).toHaveBeenCalledWith(
      "https://example.com",
      "summer-sale",
    );
    expect(await screen.findByLabelText("Short link")).toHaveValue(
      "http://api.test/summer-sale",
    );
  });

  it("checks the ending before calling the backend", async () => {
    render(<ShortenForm />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/custom ending/i), "my link");
    await submit("example.com");

    const alias = screen.getByLabelText(/custom ending/i);
    expect(screen.getByRole("alert")).toHaveTextContent(/hyphens/i);
    expect(alias).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Long URL")).not.toHaveAttribute(
      "aria-invalid",
    );
    await vi.waitFor(() => expect(alias).toHaveFocus());
    expect(createMock).not.toHaveBeenCalled();
  });

  it("points at the ending when it is already taken", async () => {
    createMock.mockRejectedValue(
      new ApiError(
        409,
        "alias_taken",
        "That ending is already taken. Please choose another one.",
      ),
    );
    render(<ShortenForm />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/custom ending/i), "launch");
    await submit("example.com");

    expect(await screen.findByRole("alert")).toHaveTextContent(/taken/i);
    const alias = screen.getByLabelText(/custom ending/i);
    expect(alias).toHaveAttribute("aria-invalid", "true");
    expect(alias).toHaveValue("launch");
    await vi.waitFor(() => expect(alias).toHaveFocus());

    await user.type(alias, "-2");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("starts over with an empty, focused input", async () => {
    createMock.mockResolvedValue(link);
    render(<ShortenForm />);
    const user = await submit("example.com");

    await user.click(
      await screen.findByRole("button", { name: "Shorten another" }),
    );

    const input = screen.getByLabelText("Long URL");
    expect(input).toHaveValue("");
    expect(screen.getByLabelText(/custom ending/i)).toHaveValue("");
    await vi.waitFor(() => expect(input).toHaveFocus());
  });
});
