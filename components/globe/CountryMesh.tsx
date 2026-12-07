"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { memo } from "react";
import * as THREE from "three";

export type CountryHandlers = {
  onTap: (id: string, name: string, event: ThreeEvent<MouseEvent>) => void;
  onHover: (id: string | null) => void;
};

type CountryMeshProps = CountryHandlers & {
  id: string;
  name: string;
  geometry: THREE.BufferGeometry;
  color: string;
  interactive: boolean;
};

/** One country outline. Memoised so hovering one country doesn't re-render the other 176. */
export const CountryMesh = memo(function CountryMesh({
  id,
  name,
  geometry,
  color,
  interactive,
  onTap,
  onHover,
}: CountryMeshProps) {
  return (
    <mesh
      geometry={geometry}
      renderOrder={1}
      onClick={interactive ? (e) => onTap(id, name, e) : undefined}
      onPointerOver={
        interactive
          ? (e) => {
              e.stopPropagation();
              onHover(id);
            }
          : undefined
      }
      onPointerOut={interactive ? () => onHover(null) : undefined}
    >
      <meshBasicMaterial color={color} side={THREE.DoubleSide} />
    </mesh>
  );
});
