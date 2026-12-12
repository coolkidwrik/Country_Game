import type { Metadata } from "next";
import { SITE } from "./site";

/**
 * Metadata for a page: its title and description in search results and link previews, and its
 * canonical URL.
 *
 * The canonical URL is the page without any query string, so a challenge link such as
 * /play/find?seed=abc&pools=continent:africa counts as the Find page, not as a page of its own.
 * Next.js replaces (doesn't merge) the layout's `openGraph` and `twitter` when a page sets them,
 * so every page gets the full set from here, including the preview picture.
 *
 * There's deliberately no `og:url`: some apps (Facebook, for one) send people to that URL rather
 * than the one that was shared, which would turn a challenge link into a plain mode page.
 */
/** The link-preview picture, as Open Graph / Twitter metadata. */
export function previewImages() {
  const { path, ...image } = SITE.previewImage;
  return [{ url: path, ...image, type: "image/png" }];
}

export function pageMetadata({
  title,
  description = SITE.description,
  path,
}: {
  /** Page title, shown as "<title> · CKWrik's Globe Quiz". Omit for the home page. */
  title?: string;
  description?: string;
  /** The page's path, e.g. "/play/find". */
  path: string;
}): Metadata {
  const fullTitle = title ? `${title} · ${SITE.name}` : SITE.name;
  const images = previewImages();
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title: fullTitle,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}
