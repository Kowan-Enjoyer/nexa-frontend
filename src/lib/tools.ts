import {
  FilesIcon,
  ImagesIcon,
  Link2Icon,
  type LucideIcon,
} from "lucide-react";

/**
 * Tool registry. The home page and the navigation are built from this list, so
 * adding a tool means adding one entry here plus its page; nothing else changes.
 */

export type ToolStatus = "live" | "soon";

export interface Tool {
  slug: string;
  name: string;
  description: string;
  href: `/${string}`;
  icon: LucideIcon;
  status: ToolStatus;
}

export const tools: readonly Tool[] = [
  {
    slug: "shorten",
    name: "URL Shortener",
    description: "Turn a long link into a short one that's easy to share.",
    href: "/shorten",
    icon: Link2Icon,
    status: "live",
  },
  {
    slug: "image-to-pdf",
    name: "Image to PDF",
    description: "Combine JPG and PNG images into a single PDF, in your order.",
    href: "/image-to-pdf",
    icon: ImagesIcon,
    status: "soon",
  },
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    description: "Join several PDFs into one file, in the order you choose.",
    href: "/merge-pdf",
    icon: FilesIcon,
    status: "soon",
  },
];

export const liveTools = (): Tool[] =>
  tools.filter((tool) => tool.status === "live");
