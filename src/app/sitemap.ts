import type { MetadataRoute } from "next";
import { BRAND } from "@/config/brand";
import { ROUTES } from "@/config/nav";
import { CLAIMS } from "@/lib/rerun/claims";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths: string[] = [...ROUTES, ...CLAIMS.map((c) => `/claims/${c.slug}`)];
  return paths.map((p) => ({ url: `${BRAND.url}${p === "/" ? "" : p}` }));
}
