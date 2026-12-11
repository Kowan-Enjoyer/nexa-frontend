"use client";

import { CheckIcon, CopyIcon, ExternalLinkIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-client";
import { env } from "@/lib/env";

import {
  type ShortLink,
  createShortLink,
  isAliasError,
  shortenErrorMessage,
} from "./api";
import { MAX_ALIAS_LENGTH, prepareAlias } from "./prepare-alias";
import { prepareUrl } from "./prepare-url";

/** Shown in front of the custom-ending field, e.g. `nxa.example/`. */
const SHORT_LINK_PREFIX = `${new URL(env.shortLinkUrl).host}/`;

/** Which field an error is about, so it can be marked and focused. */
type Field = "url" | "alias";

type FormError = { message: string; field?: Field };

type State =
  | { status: "editing"; error?: FormError }
  | { status: "submitting" }
  | { status: "done"; link: ShortLink };

/**
 * The request is not aborted when the component is hidden or unmounted: it is
 * short, and with Cache Components the page is hidden (not destroyed) on
 * navigation, so the result should still be there when the user comes back.
 */
export function ShortenForm() {
  const [value, setValue] = useState("");
  const [aliasValue, setAliasValue] = useState("");
  const [state, setState] = useState<State>({ status: "editing" });
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const aliasRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLInputElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  // Field to focus after the next update (it may be disabled or not rendered yet).
  const focusNext = useRef<"url" | "alias" | null>(null);
  const inputId = useId();
  const aliasId = useId();
  const aliasHintId = useId();
  const errorId = useId();

  // Move focus to where the next action is. Effects run after the update is
  // on the page, so the inputs are enabled and rendered by then.
  useEffect(() => {
    if (state.status === "done") {
      copyRef.current?.focus();
      return;
    }
    const field = focusNext.current;
    focusNext.current = null;
    if (field === "alias") aliasRef.current?.focus();
    else if (field === "url") inputRef.current?.focus();
  }, [state]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.status === "submitting") return;

    const prepared = prepareUrl(value);
    if (!prepared.ok) {
      fail({ message: prepared.message, field: "url" });
      return;
    }
    const alias = prepareAlias(aliasValue);
    if (!alias.ok) {
      fail({ message: alias.message, field: "alias" });
      return;
    }

    setState({ status: "submitting" });
    try {
      const link = await createShortLink(prepared.url, alias.alias);
      setCopied(false);
      setState({ status: "done", link });
    } catch (error) {
      if (error instanceof ApiError) {
        const field = isAliasError(error)
          ? "alias"
          : error.code === "invalid_url"
            ? "url"
            : undefined;
        fail({ message: shortenErrorMessage(error), field });
      } else {
        fail({ message: "Something went wrong. Please try again." });
      }
    }
  }

  function fail(error: FormError) {
    focusNext.current = error.field ?? null;
    setState({ status: "editing", error });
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
    setAliasValue("");
    setCopied(false);
    focusNext.current = "url";
    setState({ status: "editing" });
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
  const invalid = (field: Field) => (error?.field === field ? true : undefined);
  const describedBy = (field: Field, ...ids: string[]) =>
    [...ids, error?.field === field ? errorId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;
  const clearError = () => {
    if (error) setState({ status: "editing" });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor={inputId} className="text-sm font-medium">
          Long URL
        </label>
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
            clearError();
          }}
          aria-invalid={invalid("url")}
          aria-describedby={describedBy("url")}
          disabled={submitting}
          className="h-10"
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={aliasId} className="text-sm font-medium">
          Custom ending{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <div className="flex min-w-0 items-center rounded-lg border border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 dark:bg-input/30">
          <span
            aria-hidden="true"
            className="max-w-[60%] shrink-0 truncate py-2 pl-3 font-mono text-xs text-muted-foreground sm:text-sm"
          >
            {SHORT_LINK_PREFIX}
          </span>
          <Input
            ref={aliasRef}
            id={aliasId}
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={MAX_ALIAS_LENGTH}
            placeholder="my-link"
            value={aliasValue}
            onChange={(event) => {
              setAliasValue(event.target.value);
              clearError();
            }}
            aria-invalid={invalid("alias")}
            aria-describedby={describedBy("alias", aliasHintId)}
            disabled={submitting}
            className="h-10 min-w-0 flex-1 border-0 bg-transparent pl-0 font-mono shadow-none focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent"
          />
        </div>
        <p id={aliasHintId} className="text-sm text-muted-foreground">
          Letters, numbers, hyphens and underscores. Leave empty for a random
          code.
        </p>
      </div>
      <Button
        type="submit"
        size="lg"
        className="h-10 sm:self-start"
        disabled={submitting}
      >
        {submitting ? "Shortening…" : "Shorten"}
      </Button>
      {error && (
        <Alert variant="destructive" id={errorId}>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
    </form>
  );
}
