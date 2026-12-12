import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Serves docs/og-image.png at /og-image.png: the picture shown when a link to the site is
 * shared. Every page points to it (see lib/metadata.ts). To change it, replace that file; if
 * the size changes, update `previewImage` in lib/site.ts.
 */
export async function GET() {
  const image = await readFile(join(process.cwd(), "docs", "og-image.png"));
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/png" },
  });
}

// Read the file once at build time and serve it as a static asset.
export const dynamic = "force-static";
