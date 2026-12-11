import type { MetadataRoute } from "next";

import { env } from "@/lib/env";
import { PRIVACY_PATH } from "@/lib/site";
import { liveTools } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", ...liveTools().map((tool) => tool.href), PRIVACY_PATH];
  return paths.map((path) => ({
    url: `${env.siteUrl}${path === "/" ? "" : path}`,
  }));
}
