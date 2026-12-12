import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE } from "@/lib/site";

/**
 * The picture shown when the site is shared on social media or in chat apps (every page uses
 * it). It's the file at docs/og-image.png, served as it is.
 *
 * To change it, replace that file. Best at 1200×630 pixels and well under 5 MB. If the new
 * picture has a different size or isn't a PNG, update `size` and `contentType` to match.
 */
export const alt = `${SITE.name}: geography challenges on a 3D globe`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const IMAGE_PATH = join(process.cwd(), "docs", "og-image.png");

export default async function OpengraphImage() {
  const image = await readFile(IMAGE_PATH);
  return new Response(new Uint8Array(image), { headers: { "Content-Type": contentType } });
}
