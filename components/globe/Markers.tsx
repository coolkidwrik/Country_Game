"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { memo, useMemo } from "react";
import * as THREE from "three";
import { latLngToVector3 } from "./geo";
import type { CountryHandlers } from "./CountryMesh";

type MarkerProps = CountryHandlers & {
  id: string;
  name: string;
  lat: number;
  lng: number;
  color: string;
  borderColor: string;
  interactive: boolean;
};

function useSurfaceTransform(lat: number, lng: number, height: number) {
  return useMemo(() => {
    const position = latLngToVector3(lat, lng, height);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      position.clone().normalize(),
    );
    return { position, quaternion };
  }, [lat, lng, height]);
}

function markerHandlers({ id, name, interactive, onTap, onHover }: MarkerProps) {
  if (!interactive) return {};
  return {
    onClick: (e: ThreeEvent<MouseEvent>) => onTap(id, name, e),
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHover(id);
    },
    onPointerOut: () => onHover(null),
  };
}

/** A small round marker for microstates (Monaco, Vatican City, ...). */
export const MicroStateMarker = memo(function MicroStateMarker(props: MarkerProps) {
  const { position, quaternion } = useSurfaceTransform(props.lat, props.lng, 1.03);
  return (
    <group position={position} quaternion={quaternion} {...markerHandlers(props)}>
      <mesh>
        <circleGeometry args={[0.007, 12]} />
        <meshBasicMaterial color={props.borderColor} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.001]}>
        <circleGeometry args={[0.006, 12]} />
        <meshBasicMaterial color={props.color} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
});

/** A soft blob for small island nations, sized roughly to the island group. */
export const IslandMarker = memo(function IslandMarker(props: MarkerProps & { radius: number }) {
  const { position, quaternion } = useSurfaceTransform(props.lat, props.lng, 1.035);
  return (
    <group position={position} quaternion={quaternion} {...markerHandlers(props)}>
      <mesh>
        <circleGeometry args={[props.radius * 1.4, 12]} />
        <meshBasicMaterial color={props.color} transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <circleGeometry args={[props.radius, 12]} />
        <meshBasicMaterial color={props.color} transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
});
