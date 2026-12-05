import { ToolCard } from "@/components/tool-card";
import { tools } from "@/lib/tools";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-20">
      <section className="mb-10 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Small online tools, one place.
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Shorten links, turn images into a PDF, and merge PDFs. No sign-up
          needed.
        </p>
      </section>

      <section aria-label="Tools">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <li key={tool.slug}>
              <ToolCard tool={tool} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
