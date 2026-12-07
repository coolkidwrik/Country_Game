"use client";

import dynamic from "next/dynamic";

/** The globe needs WebGL, so it is only rendered in the browser and loaded in its own chunk. */
export const Globe = dynamic(() => import("@/components/globe/InteractiveGlobe"), {
  ssr: false,
  loading: () => (
    <div
      className="flex h-full w-full items-center justify-center bg-black text-neutral-400"
      role="status"
    >
      Loading globe…
    </div>
  ),
});
