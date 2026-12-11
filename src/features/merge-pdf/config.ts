import type { FileToolConfig } from "@/components/file-tool/types";
import { UPLOAD_LIMITS } from "@/lib/files";

/** Merge PDF. Files show as an icon with name and size (no page previews). */
export const mergePdfConfig: FileToolConfig = {
  rules: {
    accept: { "application/pdf": [".pdf"] },
    what: "a PDF",
    minFiles: 2,
    ...UPLOAD_LIMITS,
  },
  endpoint: "/api/pdf/merge",
  outputFilename: "nexa-merged.pdf",
  preview: "icon",
  actionLabel: "Merge PDFs",
  hint: "PDF · 2 to 20 files · 20 MB each, 100 MB in total",
};
