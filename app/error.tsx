"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
import { useEffect } from "react";

/**
 * Shown when a page throws while rendering. In this version of Next.js the recovery function is
 * called `retry` (it re-renders the page).
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="max-w-sm text-neutral-300">
        Sorry, this page ran into a problem. Trying again usually fixes it.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-xl bg-sky-500 px-5 py-2 font-semibold text-black hover:bg-sky-400"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-xl border border-neutral-600 px-5 py-2 hover:border-neutral-400"
        >
          Back to the modes
        </Link>
      </div>
    </main>
  );
}
