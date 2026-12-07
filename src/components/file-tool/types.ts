import type { FileRules } from "@/lib/files";

/** Everything that differs between file tools; the UI is shared. */
export interface FileToolConfig {
  rules: FileRules;
  /** Backend route that takes the files, e.g. `/api/pdf/merge`. */
  endpoint: `/api/${string}`;
  /** Name the result is saved under. */
  outputFilename: string;
  /** Thumbnails for images, an icon for anything else. */
  preview: "image" | "icon";
  /** Submit button text, e.g. "Merge PDFs". */
  actionLabel: string;
  /** Under the drop zone, e.g. "JPG or PNG · up to 20 files · 20 MB each". */
  hint: string;
}

export interface FileItem {
  /** Stable across reorders, for React keys and drag-and-drop. */
  id: string;
  file: File;
}
