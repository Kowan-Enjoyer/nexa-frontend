import Link from "next/link";

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Tool } from "@/lib/tools";

export function ToolCard({ tool }: { tool: Tool }) {
  const Icon = tool.icon;
  const live = tool.status === "live";

  const card = (
    <Card
      className={
        live
          ? "h-full transition-shadow group-hover/link:ring-foreground/30"
          : "h-full opacity-60"
      }
    >
      <CardHeader>
        <Icon aria-hidden className="mb-2 size-6" />
        <CardTitle className="flex items-center gap-2">
          <h2>{tool.name}</h2>
          {!live && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
              Coming soon
            </span>
          )}
        </CardTitle>
        <CardDescription>{tool.description}</CardDescription>
      </CardHeader>
    </Card>
  );

  if (!live) {
    return <div aria-disabled="true">{card}</div>;
  }

  return (
    <Link
      href={tool.href}
      className="group/link block rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      {card}
    </Link>
  );
}
