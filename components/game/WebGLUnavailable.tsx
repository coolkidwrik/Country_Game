"use client";

import Link from "next/link";
import { createPortal } from "react-dom";

/**
 * Shown on the game pages when the browser can't draw the 3D globe. Every mode needs the globe,
 * so this covers the game with an explanation and things to try. It's rendered by the shared
 * globe, which sits behind the page, so it's moved to the end of <body> to appear on top.
 */
export function WebGLUnavailable() {
  return createPortal(
    <div
      role="alert"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black p-6 text-white"
    >
      <div className="max-w-md space-y-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-6">
        <h1 className="text-xl font-bold">The globe can&rsquo;t be shown on this device</h1>
        <p className="text-sm text-neutral-300">
          Globe Quiz draws the globe with WebGL, which your browser has turned off or doesn&rsquo;t
          support. You could try:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-300">
          <li>turning on hardware acceleration in your browser&rsquo;s settings,</li>
          <li>updating your browser, or opening the site in Chrome, Firefox, Safari or Edge,</li>
          <li>using a different device.</li>
        </ul>
        <Link
          href="/"
          className="inline-block rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-black hover:bg-sky-400"
        >
          Back to the modes
        </Link>
      </div>
    </div>,
    document.body,
  );
}
