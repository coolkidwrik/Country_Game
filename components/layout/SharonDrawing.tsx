import Image from "next/image";
import drawing from "@/docs/interesting_ponies.jpg";

const CAPTION = "Contributions of Sharon";

/**
 * A little easter egg for the footer: a thumbnail of Sharon's drawing, with a caption on hover
 * (or keyboard focus). Clicking it opens the full drawing in a new tab. Next.js resizes the
 * thumbnail, so the footer only loads a few kilobytes, not the full-size picture.
 */
export function SharonDrawing() {
  return (
    <a
      href={drawing.src}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${CAPTION}: a drawing of two ponies standing on a world map (opens the full picture)`}
      className="group relative block shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300"
    >
      <Image
        src={drawing}
        alt=""
        sizes="56px"
        className="h-auto w-14 rounded-md bg-white ring-1 ring-white/20 transition group-hover:scale-110 group-hover:ring-sky-400 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute right-0 bottom-full mb-2 rounded-md bg-neutral-900 px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {CAPTION}
      </span>
    </a>
  );
}
