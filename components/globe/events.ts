import type { ThreeEvent } from "@react-three/fiber";

/**
 * react-three-fiber fires onClick even when the pointer was dragged to rotate the globe. `delta`
 * is the distance in px between pointer down and up, so small values are real clicks.
 */
export function isTap(event: ThreeEvent<MouseEvent>, thresholdPx: number): boolean {
  return event.delta <= thresholdPx;
}
