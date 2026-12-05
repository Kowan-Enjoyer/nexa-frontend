import Link from "next/link";

import { liveTools } from "@/lib/tools";

export function SiteHeader() {
  const navTools = liveTools();

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          NEXA
        </Link>
        {navTools.length > 0 && (
          <nav aria-label="Tools" className="hidden gap-6 text-sm sm:flex">
            {navTools.map((tool) => (
              <Link
                key={tool.slug}
                href={tool.href}
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                {tool.name}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
