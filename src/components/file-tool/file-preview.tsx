"use client";

import { FileTextIcon, ImageIcon } from "lucide-react";

import { useObjectUrl } from "@/lib/object-url";

/** A small thumbnail for images, or an icon. */
export function FilePreview({
  file,
  kind,
}: {
  file: File;
  kind: "image" | "icon";
}) {
  const url = useObjectUrl(kind === "image" ? file : null);
  const box =
    "flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted";

  if (kind === "icon") {
    return (
      <span className={box}>
        <FileTextIcon
          aria-hidden="true"
          className="size-6 text-muted-foreground"
        />
      </span>
    );
  }
  return (
    <span className={box}>
      {url ? (
        // A local blob: URL; next/image can't optimize it and doesn't need to.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        <ImageIcon
          aria-hidden="true"
          className="size-6 text-muted-foreground"
        />
      )}
    </span>
  );
}
