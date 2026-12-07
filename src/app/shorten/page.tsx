import type { Metadata } from "next";

import { ShortenForm } from "@/features/shortener/shorten-form";

export const metadata: Metadata = {
  title: "URL Shortener",
  description:
    "Turn a long link into a short one that's easy to share. Free, no sign-up.",
};

export default function ShortenPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-20">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Shorten a link
      </h1>
      <p className="mt-3 mb-8 text-muted-foreground">
        Paste a long URL and get a short link that&apos;s easy to share.
      </p>
      <ShortenForm />
    </div>
  );
}
