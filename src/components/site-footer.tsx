import Link from "next/link";

import { PRIVACY_PATH } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <span>NEXA: small online tools, one place.</span>
        <Link
          href={PRIVACY_PATH}
          className="underline-offset-4 hover:text-foreground hover:underline"
        >
          Privacy &amp; terms
        </Link>
      </div>
    </footer>
  );
}
