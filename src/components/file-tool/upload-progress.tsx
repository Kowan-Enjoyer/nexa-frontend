"use client";

import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";

/**
 * Upload progress, then an indeterminate bar while the server works: at 100%
 * uploaded the result isn't ready yet.
 */
export function UploadProgress({
  phase,
  fraction,
}: {
  phase: "uploading" | "processing";
  fraction: number;
}) {
  const uploading = phase === "uploading";
  return (
    <Progress
      value={uploading ? Math.round(fraction * 100) : null}
      className="w-full"
    >
      <ProgressLabel>{uploading ? "Uploading…" : "Processing…"}</ProgressLabel>
      {uploading && <ProgressValue />}
    </Progress>
  );
}
