"use client";

import { CheckIcon, CopyIcon, ExternalLinkIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-client";

import { type ShortLink, createShortLink, shortenErrorMessage } from "./api";
import { prepareUrl } from "./prepare-url";

type State =
  | { status: "editing"; error?: string }
  | { status: "submitting" }
  | { status: "done"; link: ShortLink };

/**
 * The request is not aborted when the component is hidden or unmounted: it is
 * short, and with Cache Components the page is hidden (not destroyed) on
 * navigation, so the result should still be there when the user comes back.
 */
export function ShortenForm() {
  const [value, setValue] = useState("");
  const [state, setState] = useState<State>({ status: "editing" });
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLInputElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const inputId = useId();
  const errorId = useId();

  // Move focus to where the next action is.
  useEffect(() => {
    if (state.status === "done") copyRef.current?.focus();
  }, [state.status]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.status === "submitting") return;

    const prepared = prepareUrl(value);
    if (!prepared.ok) {
      setState({ status: "editing", error: prepared.message });
      inputRef.current?.focus();
      return;
    }

    setState({ status: "submitting" });
    try {
      const link = await createShortLink(prepared.url);
      setCopied(false);
      setState({ status: "done", link });
    } catch (error) {
      const message =
        error instanceof ApiError
          ? shortenErrorMessage(error)
          : "Something went wrong. Please try again.";
      setState({ status: "editing", error: message });
    }
  }

  async function copy(text: string) {
    try {
      // Undefined outside secure contexts (plain-HTTP LAN addresses).
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard");
    } catch {
      resultRef.current?.select();
      toast("Couldn't copy automatically", {
        description: "The link is selected. Press and hold it to copy.",
      });
    }
  }

  function startOver() {
    setValue("");
    setCopied(false);
    setState({ status: "editing" });
    // The input is rendered again after this update.
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  if (state.status === "done") {
    const { link } = state;
    return (
      <section
        aria-labelledby={`${inputId}-result`}
        className="flex flex-col gap-4 rounded-xl border p-4 sm:p-6"
      >
        <h2 id={`${inputId}-result`} className="font-medium">
          Your short link is ready
        </h2>
        <p role="status" className="sr-only">
          Short link created: {link.short_url}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            ref={resultRef}
            readOnly
            value={link.short_url}
            aria-label="Short link"
            onFocus={(event) => event.currentTarget.select()}
            className="h-10 font-mono sm:flex-1"
          />
          <Button
            ref={copyRef}
            size="lg"
            className="h-10"
            onClick={() => copy(link.short_url)}
          >
            {copied ? (
              <CheckIcon data-icon="inline-start" />
            ) : (
              <CopyIcon data-icon="inline-start" />
            )}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <p className="text-sm break-all text-muted-foreground">
          Goes to {link.url}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={startOver}>
            Shorten another
          </Button>
          <a
            href={link.short_url}
            target="_blank"
            rel="noopener"
            className={buttonVariants({ variant: "ghost" })}
          >
            Open link
            <ExternalLinkIcon data-icon="inline-end" />
          </a>
        </div>
      </section>
    );
  }

  const submitting = state.status === "submitting";
  const error = state.status === "editing" ? state.error : undefined;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <label htmlFor={inputId} className="text-sm font-medium">
        Long URL
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          ref={inputRef}
          id={inputId}
          // type="text" so a scheme-less address like example.com isn't
          // blocked by the browser; inputMode still brings up the URL keyboard.
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="https://example.com/a/very/long/link"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setState({ status: "editing" });
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          disabled={submitting}
          className="h-10 sm:flex-1"
        />
        <Button type="submit" size="lg" className="h-10" disabled={submitting}>
          {submitting ? "Shortening…" : "Shorten"}
        </Button>
      </div>
      {error && (
        <Alert variant="destructive" id={errorId}>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </form>
  );
}
