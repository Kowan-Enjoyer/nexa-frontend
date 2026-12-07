"use client";

import { UploadIcon } from "lucide-react";
import { useDropzone } from "react-dropzone";

import { Button } from "@/components/ui/button";
import type { FileRules } from "@/lib/files";
import { cn } from "@/lib/utils";

interface FileDropzoneProps {
  rules: FileRules;
  hint: string;
  hasFiles: boolean;
  disabled?: boolean;
  /** Every picked or dropped file, accepted or not; the caller checks them. */
  onFiles: (files: File[]) => void;
}

/**
 * Drag and drop on desktop, the system file picker everywhere. `accept` also
 * filters the picker, which makes iOS convert HEIC photos to JPEG.
 */
export function FileDropzone({
  rules,
  hint,
  hasFiles,
  disabled,
  onFiles,
}: FileDropzoneProps) {
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: rules.accept,
    multiple: true,
    disabled,
    // The button opens the picker; clicking the whole area would open it twice.
    noClick: true,
    noKeyboard: true,
    onDrop: (accepted, rejected) =>
      onFiles([...accepted, ...rejected.map((rejection) => rejection.file)]),
  });

  return (
    <div
      {...getRootProps({
        className: cn(
          "flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors",
          isDragActive ? "border-primary bg-muted" : "border-border",
          disabled && "opacity-50",
        ),
      })}
    >
      <input {...getInputProps()} data-testid="file-input" />
      <UploadIcon aria-hidden="true" className="size-8 text-muted-foreground" />
      {/* Phones can't drag files in, so only the button shows there. */}
      <p className="hidden text-sm sm:block">
        {isDragActive ? "Drop to add them" : "Drag files here, or"}
      </p>
      <Button
        type="button"
        size="lg"
        variant={hasFiles ? "outline" : "default"}
        onClick={open}
        disabled={disabled}
      >
        {hasFiles ? "Add more files" : "Choose files"}
      </Button>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}
