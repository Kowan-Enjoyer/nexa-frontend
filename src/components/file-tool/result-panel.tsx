"use client";

import { CheckCircle2Icon, DownloadIcon } from "lucide-react";
import { useEffect, useId, useRef } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { formatBytes } from "@/lib/files";
import { useObjectUrl } from "@/lib/object-url";
import { cn } from "@/lib/utils";

/**
 * The finished file. The download is a real link the person taps, which
 * works on iOS and Android where a download started from script may be
 * blocked or open in a viewer.
 */
export function ResultPanel({
  blob,
  filename,
  onStartOver,
}: {
  blob: Blob;
  filename: string;
  onStartOver: () => void;
}) {
  const url = useObjectUrl(blob);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const headingId = useId();

  useEffect(() => {
    if (url) linkRef.current?.focus();
  }, [url]);

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col items-center gap-4 rounded-xl border p-6 text-center"
    >
      <CheckCircle2Icon aria-hidden="true" className="size-10 text-primary" />
      <h2 id={headingId} className="text-lg font-medium">
        Your file is ready
      </h2>
      <p className="text-sm text-muted-foreground">
        {filename} · {formatBytes(blob.size)}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <a
          ref={linkRef}
          href={url}
          download={filename}
          aria-disabled={!url}
          className={cn(
            buttonVariants({ size: "lg" }),
            !url && "pointer-events-none opacity-50",
          )}
        >
          <DownloadIcon data-icon="inline-start" />
          Download
        </a>
        <Button type="button" size="lg" variant="outline" onClick={onStartOver}>
          Start over
        </Button>
      </div>
    </section>
  );
}
