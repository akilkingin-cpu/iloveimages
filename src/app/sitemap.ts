
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://iloveimages-bw3a.vercel.app";

  const pages = [
    "",
    "/compress-image",
    "/resize-image",
    "/convert-image",
    "/crop-image",
    "/background-remover",
    "/photo-editor",
    "/photo-enhancer",
    "/add-text-to-image",
  ];

  return pages.map((page) => ({
    url: `${baseUrl}${page}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: page === "" ? 1 : 0.8,
  }));
}
