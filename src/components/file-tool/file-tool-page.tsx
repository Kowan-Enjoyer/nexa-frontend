"use client";

import { useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import { addFiles, formatBytes } from "@/lib/files";
import { uploadFiles } from "@/lib/upload";

import { FileDropzone } from "./file-dropzone";
import { ResultPanel } from "./result-panel";
import { SortableFileList } from "./sortable-file-list";
import type { FileItem, FileToolConfig } from "./types";
import { UploadProgress } from "./upload-progress";

type Phase =
  | { status: "editing"; error?: string }
  | { status: "uploading"; fraction: number }
  | { status: "processing" }
  | { status: "done"; blob: Blob };

let nextId = 0;
const toItem = (file: File): FileItem => ({ id: `file-${++nextId}`, file });

function uploadErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "Something went wrong. Please try again.";
  }
  if (error.code === "rate_limited") {
    return error.retryAfterSeconds
      ? `Too many uploads. Try again in ${error.retryAfterSeconds} s.`
      : "Too many uploads. Try again in a minute.";
  }
  // The backend's messages are written for the person using the site.
  return error.message;
}

const isAbort = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  (error as { name?: unknown }).name === "AbortError";

/**
 * The shared UI of every file tool: pick files → order them → upload with
 * progress → processing → download. Each tool only supplies a config.
 *
 * Navigating away doesn't cancel a running upload: with Cache Components the
 * page is hidden, not destroyed, so the result is there when the person
 * comes back. The Cancel button does stop it.
 */
export function FileToolPage({ config }: { config: FileToolConfig }) {
  const { rules } = config;
  const [items, setItems] = useState<FileItem[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>({ status: "editing" });
  const abortRef = useRef<AbortController | null>(null);

  const busy = phase.status === "uploading" || phase.status === "processing";
  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);
  const missing = Math.max(0, rules.minFiles - items.length);

  function add(files: File[]) {
    const result = addFiles(
      items.map((item) => item.file),
      files,
      rules,
    );
    setItems([...items, ...result.added.map(toItem)]);
    setProblems(result.problems);
    setPhase({ status: "editing" });
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setItems(next);
  }

  function remove(id: string) {
    setItems(items.filter((item) => item.id !== id));
    setProblems([]);
  }

  async function submit() {
    if (busy || missing > 0) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setProblems([]);
    setPhase({ status: "uploading", fraction: 0 });
    try {
      const blob = await uploadFiles(
        config.endpoint,
        items.map((item) => item.file),
        {
          signal: controller.signal,
          onProgress: (fraction) =>
            setPhase((current) =>
              current.status === "uploading"
                ? { status: "uploading", fraction }
                : current,
            ),
          onUploaded: () => setPhase({ status: "processing" }),
        },
      );
      setPhase({ status: "done", blob });
    } catch (error) {
      setPhase(
        isAbort(error)
          ? { status: "editing" }
          : { status: "editing", error: uploadErrorMessage(error) },
      );
    } finally {
      abortRef.current = null;
    }
  }

  function startOver() {
    setItems([]);
    setProblems([]);
    setPhase({ status: "editing" });
  }

  const announcement =
    phase.status === "uploading"
      ? "Uploading."
      : phase.status === "processing"
        ? "Upload complete. Processing."
        : phase.status === "done"
          ? "Your file is ready to download."
          : "";

  return (
    <div className="flex flex-col gap-4">
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {phase.status === "done" ? (
        <ResultPanel
          blob={phase.blob}
          filename={config.outputFilename}
          onStartOver={startOver}
        />
      ) : (
        <>
          <FileDropzone
            rules={rules}
            hint={config.hint}
            hasFiles={items.length > 0}
            disabled={busy}
            onFiles={add}
          />

          {problems.length > 0 && (
            <Alert variant="destructive">
              <AlertDescription>
                <ul className="flex flex-col gap-1">
                  {problems.map((problem, index) => (
                    <li key={index}>{problem}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {items.length > 0 && (
            <>
              <SortableFileList
                items={items}
                preview={config.preview}
                disabled={busy}
                onMove={move}
                onRemove={remove}
              />
              <p className="text-sm text-muted-foreground">
                {items.length} {items.length === 1 ? "file" : "files"} ·{" "}
                {formatBytes(totalBytes)}
                {missing > 0 &&
                  ` · Add at least ${rules.minFiles} files to continue.`}
              </p>
            </>
          )}

          {busy ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <UploadProgress
                phase={phase.status}
                fraction={phase.status === "uploading" ? phase.fraction : 1}
              />
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => abortRef.current?.abort()}
              >
                Cancel
              </Button>
            </div>
          ) : (
            items.length > 0 && (
              <Button
                type="button"
                size="lg"
                className="sm:self-start"
                disabled={missing > 0}
                onClick={submit}
              >
                {config.actionLabel}
              </Button>
            )
          )}

          {phase.status === "editing" && phase.error && (
            <Alert variant="destructive">
              <AlertDescription className="flex flex-col items-start gap-2">
                {phase.error}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={submit}
                >
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </>
      )}

      <p className="text-sm text-muted-foreground">
        Files are deleted from our server immediately after processing.
      </p>
    </div>
  );
}
