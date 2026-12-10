
import type { SEOData, SEOProps } from "../types/seo";
import { siteConfig } from "./site-config";

export function buildSEO(options: SEOProps = {}): SEOData {
  return {
    title: options.title || siteConfig.name,
    description: options.description || siteConfig.description,
    canonicalURL: options.canonicalURL,
    ogImage: options.ogImage,
    ogType: options.ogType || "website",
    noindex: options.noindex ?? false,
    nofollow: options.nofollow ?? false,
  };
}
