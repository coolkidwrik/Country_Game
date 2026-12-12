import Link from "next/link";

/** The way back to the mode list from a game's setup or results screen. */
export function BackToModes() {
  return (
    <Link
      href="/"
      className="pointer-events-auto absolute top-4 left-4 z-20 inline-flex items-center gap-2 rounded-xl border border-sky-400/60 bg-neutral-950/85 px-4 py-2 text-sm font-semibold text-white shadow-lg backdrop-blur transition hover:border-sky-300 hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-current">
        <path d="M12.7 4.3a1 1 0 0 1 0 1.4L8.42 10l4.3 4.3a1 1 0 0 1-1.42 1.4l-5-5a1 1 0 0 1 0-1.4l5-5a1 1 0 0 1 1.4 0Z" />
      </svg>
      All modes
    </Link>
  );
}
