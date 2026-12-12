"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { latLngToVector3 } from "./geo";
import type { GlobeFocus, LatLng } from "./types";
import { getCountryAnchor } from "./world";

const DURATION_MS = 1_100;

type Flight = {
  fromDirection: THREE.Vector3;
  rotation: THREE.Quaternion;
  fromDistance: number;
  toDistance: number;
  startedAt: number;
};

/** The point a focus turns the camera to, or undefined if it only zooms (or the id is unknown). */
export function resolveFocus(focus: GlobeFocus): LatLng | undefined {
  if ("zoom" in focus) return undefined;
  return "id" in focus ? getCountryAnchor(focus.id) : focus;
}

/**
 * How far away the camera should be to show the whole globe: `baseDistance`, backed off on
 * narrow (portrait) screens because the field of view is vertical.
 */
export function fitDistance(baseDistance: number, aspect: number, maxDistance: number): number {
  return Math.min(maxDistance, baseDistance * Math.max(1, 1 / aspect) ** 0.7);
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Flies the camera along the shortest arc around the globe to `focus`. Uses a quaternion slerp
 * rather than lerping positions, so it also works when the target is on the opposite side.
 * A `{ zoom: "default" }` focus keeps the direction and only eases the distance back to
 * `defaultDistance`. Respects prefers-reduced-motion by jumping instead of animating.
 */
export function CameraRig({
  focus,
  defaultDistance,
}: {
  focus?: GlobeFocus | null;
  /** Distance a `{ zoom: "default" }` focus returns to. */
  defaultDistance: number;
}) {
  // Read when a focus arrives, not a reason to re-run the flight when the screen is resized.
  const defaultDistanceRef = useRef(defaultDistance);
  useEffect(() => {
    defaultDistanceRef.current = defaultDistance;
  }, [defaultDistance]);

  // three.js objects are mutated imperatively, so read them from the store with get() rather
  // than holding them as hook values (which the React Compiler treats as immutable).
  const get = useThree((state) => state.get);
  const flight = useRef<Flight | null>(null);

  useEffect(() => {
    if (!focus) return;
    const zoomOnly = "zoom" in focus;
    const target = resolveFocus(focus);
    if (!zoomOnly && !target) return;

    const { camera, controls } = get();
    const orbit = controls as OrbitControlsImpl | null;
    const fromDistance = camera.position.length();
    const fromDirection = camera.position.clone().normalize();
    const toDistance = zoomOnly ? defaultDistanceRef.current : (focus.distance ?? fromDistance);
    const toDirection = target
      ? latLngToVector3(target.lat, target.lng, 1).normalize()
      : fromDirection.clone();

    if (prefersReducedMotion()) {
      camera.position.copy(toDirection.multiplyScalar(toDistance));
      camera.lookAt(0, 0, 0);
      orbit?.update();
      return;
    }

    flight.current = {
      fromDirection,
      rotation: new THREE.Quaternion().setFromUnitVectors(fromDirection, toDirection),
      fromDistance,
      toDistance,
      startedAt: performance.now(),
    };
    if (orbit) orbit.enabled = false;
  }, [focus, get]);

  useFrame((state) => {
    const current = flight.current;
    if (!current) return;

    const orbit = state.controls as OrbitControlsImpl | null;
    const t = Math.min(1, (performance.now() - current.startedAt) / DURATION_MS);
    const eased = easeInOutCubic(t);
    const step = new THREE.Quaternion().slerp(current.rotation, eased);
    const distance = THREE.MathUtils.lerp(current.fromDistance, current.toDistance, eased);

    state.camera.position.copy(
      current.fromDirection.clone().applyQuaternion(step).multiplyScalar(distance),
    );
    state.camera.lookAt(0, 0, 0);

    if (t >= 1) {
      flight.current = null;
      if (orbit) orbit.enabled = true;
    }
    orbit?.update();
  });

  return null;
}
