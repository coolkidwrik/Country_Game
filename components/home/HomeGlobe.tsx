"use client";

import { useSyncExternalStore } from "react";
import { useStageGlobe } from "@/components/stage/GlobeStage";

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Sets the shared globe up as the home page's background: darkened, slowly turning, and purely
 * decorative (it can't be clicked or dragged). It stops turning for people who prefer reduced
 * motion, and if the browser can't draw it, the page simply goes without it.
 */
export function HomeGlobe() {
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );

  useStageGlobe({
    view: { lat: 25, lng: 20 },
    passive: true,
    dimmed: true,
    hoverHighlight: false,
    autoRotate: !reducedMotion,
    ariaLabel: "Decorative spinning globe",
  });

  return null;
}
