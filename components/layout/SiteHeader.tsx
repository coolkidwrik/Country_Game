import Link from "next/link";
import { SITE } from "@/lib/site";

/** The home page's header: just the site name, in the same style as CKWrik's Travel Blog. */
export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 bg-black/30 px-6 py-4 backdrop-blur-md sm:px-8">
      <Link
        href="/"
        className="text-lg font-semibold tracking-tight whitespace-nowrap text-white sm:text-xl"
      >
        {SITE.author.name}&rsquo;s <span className="text-sky-400">{SITE.shortName}</span>
      </Link>
    </header>
  );
}
