"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { latLngToVector3 } from "./geo";
import { getCountryAnchor } from "./world";

/**
 * Test-only bridge for Playwright. WebGL has no DOM to query, so end-to-end tests ask the globe
 * where a country is on screen and click that point, which still exercises the real raycasting
 * and click handling. Only mounted when NEXT_PUBLIC_E2E=1 at build time.
 */
export type GlobeTestApi = {
  /** Point the camera straight at a country. */
  lookAt: (id: string) => boolean;
  /** Screen coordinates of a country's anchor, or null if unknown or facing away. */
  project: (id: string) => { x: number; y: number } | null;
  /** Where the camera is: its distance from the centre and the direction it looks from. */
  camera: () => { distance: number; direction: [number, number, number] };
};

declare global {
  interface Window {
    __globeTest?: GlobeTestApi;
  }
}

export function E2EHooks() {
  const get = useThree((state) => state.get);

  useEffect(() => {
    window.__globeTest = {
      lookAt(id) {
        const { camera, controls } = get();
        const anchor = getCountryAnchor(id);
        if (!anchor) return false;
        const distance = camera.position.length();
        camera.position.copy(
          latLngToVector3(anchor.lat, anchor.lng, 1).normalize().multiplyScalar(distance),
        );
        camera.lookAt(0, 0, 0);
        (controls as OrbitControlsImpl | null)?.update();
        return true;
      },
      camera() {
        const { position } = get().camera;
        const { x, y, z } = position.clone().normalize();
        return { distance: position.length(), direction: [x, y, z] };
      },
      project(id) {
        const { camera, gl } = get();
        const anchor = getCountryAnchor(id);
        if (!anchor) return null;
        const point = latLngToVector3(anchor.lat, anchor.lng, 1.04);
        const facing = point.clone().normalize().dot(camera.position.clone().normalize());
        if (facing < 0.3) return null;
        const ndc = point.project(camera);
        const rect = gl.domElement.getBoundingClientRect();
        return {
          x: rect.left + ((ndc.x + 1) / 2) * rect.width,
          y: rect.top + ((1 - ndc.y) / 2) * rect.height,
        };
      },
    };
    return () => {
      delete window.__globeTest;
    };
  }, [get]);

  return null;
}
