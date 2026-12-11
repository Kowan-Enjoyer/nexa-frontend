import type { FileToolConfig } from "@/components/file-tool/types";
import { UPLOAD_LIMITS } from "@/lib/files";

/**
 * Image to PDF. `image/jpeg` + `image/png` only: that filter makes iOS hand
 * over HEIC photos as JPEG. Don't add `image/heic`.
 */
export const imageToPdfConfig: FileToolConfig = {
  rules: {
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
    },
    what: "a JPG or PNG image",
    minFiles: 1,
    ...UPLOAD_LIMITS,
  },
  endpoint: "/api/pdf/from-images",
  outputFilename: "nexa-images.pdf",
  preview: "image",
  actionLabel: "Convert to PDF",
  hint: "JPG or PNG · up to 20 images · 20 MB each, 100 MB in total",
};
