import { products, solutions, connections } from "@/lib/showcase";
import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "",
    "/pricing",
    "/contact",
    "/help",
    "/trust",
    "/research",
    "/status",
    "/privacy",
    "/terms",
    "/product",
    "/integrations",
    "/solutions",
    "/scanner",
    "/calculator",
    "/about",
    "/demo",
    ...products.map((x) => "/product/" + x.slug),
    ...solutions.map((x) => "/solutions/" + x.slug),
    ...connections.map((x) => "/integrations/" + x.slug),
  ].map((path) => ({ url: (process.env.NEXT_PUBLIC_SITE_URL || "https://pulseshelf.in") + path }));
}
