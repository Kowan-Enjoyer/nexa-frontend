import type { Metadata } from "next";

import { FileToolPage } from "@/components/file-tool/file-tool-page";
import { mergePdfConfig } from "@/features/merge-pdf/config";

export const metadata: Metadata = {
  title: "Merge PDF",
  description:
    "Join several PDFs into one file, in the order you choose. Form fields are kept. Free, no sign-up.",
};

export default function MergePdfPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-20">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Merge PDF
      </h1>
      <p className="mt-3 mb-8 text-muted-foreground">
        Add your PDFs, put them in order, and get one PDF with all their pages.
      </p>
      <FileToolPage config={mergePdfConfig} />
    </div>
  );
}
