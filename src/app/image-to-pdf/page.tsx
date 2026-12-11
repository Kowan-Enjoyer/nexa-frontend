import type { Metadata } from "next";

import { FileToolPage } from "@/components/file-tool/file-tool-page";
import { imageToPdfConfig } from "@/features/image-to-pdf/config";

export const metadata: Metadata = {
  title: "Image to PDF",
  description:
    "Combine JPG and PNG images into one PDF, in the order you choose. Photos come out upright. Free, no sign-up.",
};

export default function ImageToPdfPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-20">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Image to PDF
      </h1>
      <p className="mt-3 mb-8 text-muted-foreground">
        Add your photos or screenshots, put them in order, and get one PDF with
        a page for each image.
      </p>
      <FileToolPage config={imageToPdfConfig} />
    </div>
  );
}
