
export type OpenGraphType = "website" | "article" | "product";

export interface SEOProps {
  title?: string;
  description?: string;
  canonicalURL?: string;
  ogImage?: string;
  ogType?: OpenGraphType;
  noindex?: boolean;
  nofollow?: boolean;
}

export interface SEOData {
  title: string;
  description: string;
  canonicalURL?: string;
  ogImage?: string;
  ogType: OpenGraphType;
  noindex: boolean;
  nofollow: boolean;
}
