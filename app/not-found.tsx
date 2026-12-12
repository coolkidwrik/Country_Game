import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

// Kept as a Server Component: Next.js sends the root not-found file with every page.
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-sm tracking-widest text-neutral-400 uppercase">404</p>
      <h1 className="text-3xl font-bold">This place isn&rsquo;t on the map</h1>
      <p className="max-w-sm text-neutral-300">
        The page you were looking for doesn&rsquo;t exist. It may have moved, or the link may be
        mistyped.
      </p>
      <Link
        href="/"
        className="rounded-xl bg-sky-500 px-5 py-2 font-semibold text-black hover:bg-sky-400"
      >
        Back to the modes
      </Link>
    </main>
  );
}
