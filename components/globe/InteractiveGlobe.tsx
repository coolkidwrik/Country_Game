"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { CameraRig, fitDistance } from "./CameraRig";
import { DEFAULT_THEME, ISLAND_NATIONS, MICRO_STATES } from "./constants";
import { CountryMesh } from "./CountryMesh";
import { E2EHooks } from "./E2EHooks";
import { GlobeErrorBoundary } from "./GlobeErrorBoundary";
import { isTap } from "./events";
import { latLngToVector3 } from "./geo";
import {
  buildBorderGeometry,
  buildCountryMeshes,
  type CountryMesh as CountryMeshData,
} from "./geometry";
import { IslandMarker, MicroStateMarker } from "./Markers";
import { StarField } from "./StarField";
import type { GlobeCountry, GlobeTheme, InteractiveGlobeProps } from "./types";
import { useWebGLSupport } from "./webgl";
import { borderKey, borderLines, WORLD_FEATURES } from "./world";

const DEFAULT_DISTANCE = 3;
const MAX_DISTANCE = 5;
const E2E = process.env.NEXT_PUBLIC_E2E === "1";

// Geometry depends only on the bundled map data, so build it once per page load.
let cachedMeshes: CountryMeshData[] | null = null;
let cachedBorders: THREE.BufferGeometry | null = null;
function getMeshes() {
  cachedMeshes ??= buildCountryMeshes(WORLD_FEATURES);
  return cachedMeshes;
}
function getAllBorders() {
  cachedBorders ??= buildBorderGeometry(borderLines());
  return cachedBorders;
}

/**
 * The border lines to draw. With no hidden borders this is the shared, cached geometry; hiding
 * some builds a one-off geometry, which is disposed of when it's no longer needed.
 */
function useBorders(hiddenBorders: InteractiveGlobeProps["hiddenBorders"]) {
  const key = (hiddenBorders ?? [])
    .map(([a, b]) => borderKey(a, b))
    .sort()
    .join(",");
  const custom = useMemo(
    () => (key ? buildBorderGeometry(borderLines(new Set(key.split(",")))) : null),
    [key],
  );
  useEffect(() => () => custom?.dispose(), [custom]);
  return custom ?? getAllBorders();
}

function lighten(color: string, amount: number): string {
  return `#${new THREE.Color(color).lerp(new THREE.Color("#ffffff"), amount).getHexString()}`;
}

/**
 * Backs the camera off on narrow (portrait) screens so the whole globe fits, since the field of
 * view is vertical. Runs when the canvas size changes, not on every frame, so it never fights
 * the player's own zooming.
 */
function FitToViewport({ distance }: { distance: number }) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { camera, controls } = get();
    camera.position.setLength(distance);
    (controls as { update?: () => void } | null)?.update?.();
  }, [distance, get]);
  return null;
}

/** Shows a pointer cursor while hovering a country. */
function HoverCursor({ active }: { active: boolean }) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    get().gl.domElement.style.cursor = active ? "pointer" : "";
  }, [active, get]);
  return null;
}

type SceneProps = Required<
  Pick<
    InteractiveGlobeProps,
    | "interactive"
    | "showBorders"
    | "hoverHighlight"
    | "autoRotate"
    | "dragThresholdPx"
    | "starCount"
  >
> &
  Pick<InteractiveGlobeProps, "countryColors" | "onCountryClick" | "focus" | "hiddenBorders"> & {
    theme: GlobeTheme;
    baseDistance: number;
  };

function GlobeScene({
  countryColors,
  onCountryClick,
  focus,
  hiddenBorders,
  interactive,
  showBorders,
  hoverHighlight,
  autoRotate,
  dragThresholdPx,
  starCount,
  theme,
  baseDistance,
}: SceneProps) {
  const meshes = getMeshes();
  const borders = useBorders(hiddenBorders);
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  const defaultDistance = fitDistance(baseDistance, aspect, MAX_DISTANCE);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Keep the latest callback in a ref so handlers passed to memoised children stay stable.
  const onClickRef = useRef(onCountryClick);
  useEffect(() => {
    onClickRef.current = onCountryClick;
  }, [onCountryClick]);

  const handleTap = useCallback(
    (id: string, name: string, event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      if (!isTap(event, dragThresholdPx)) return;
      onClickRef.current?.({ id, name } satisfies GlobeCountry);
    },
    [dragThresholdPx],
  );
  const handleHover = useCallback((id: string | null) => setHoveredId(id), []);

  const activeHover = interactive && hoverHighlight ? hoveredId : null;
  // Only plain land is lightened on hover, so game colours (right/wrong) stay exact.
  const colorFor = (id: string) => {
    const assigned = countryColors?.[id];
    if (assigned) return assigned;
    return id === activeHover ? lighten(theme.land, theme.hoverLighten) : theme.land;
  };

  return (
    <>
      <StarField count={starCount} radius={10} />

      {/* Ocean. Also swallows clicks so they can't pass through to countries on the far side. */}
      <mesh
        renderOrder={0}
        onClick={(e) => e.stopPropagation()}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredId(null);
        }}
      >
        <sphereGeometry args={[0.96, 48, 48]} />
        <meshBasicMaterial
          color={theme.ocean}
          transparent={theme.oceanOpacity < 1}
          opacity={theme.oceanOpacity}
          depthWrite={theme.oceanOpacity >= 1}
        />
      </mesh>

      {meshes.map(({ id, name, geometry }) => (
        <CountryMesh
          key={id}
          id={id}
          name={name}
          geometry={geometry}
          color={colorFor(id)}
          interactive={interactive}
          onTap={handleTap}
          onHover={handleHover}
        />
      ))}

      {showBorders && (
        <lineSegments geometry={borders} renderOrder={2} raycast={() => null}>
          <lineBasicMaterial color={theme.border} depthWrite={false} />
        </lineSegments>
      )}

      {Object.entries(MICRO_STATES).map(([id, m]) => (
        <MicroStateMarker
          key={id}
          id={id}
          name={m.name}
          lat={m.lat}
          lng={m.lng}
          color={colorFor(id)}
          borderColor={theme.border}
          interactive={interactive}
          onTap={handleTap}
          onHover={handleHover}
        />
      ))}

      {Object.entries(ISLAND_NATIONS).map(([id, m]) => (
        <IslandMarker
          key={id}
          id={id}
          name={m.name}
          lat={m.lat}
          lng={m.lng}
          radius={m.radius}
          color={colorFor(id)}
          borderColor={theme.border}
          interactive={interactive}
          onTap={handleTap}
          onHover={handleHover}
        />
      ))}

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={1.4}
        maxDistance={MAX_DISTANCE}
        rotateSpeed={0.5}
        zoomSpeed={0.6}
        autoRotate={autoRotate}
        autoRotateSpeed={0.4}
      />
      <CameraRig focus={focus} defaultDistance={defaultDistance} />
      <FitToViewport distance={defaultDistance} />
      <HoverCursor active={activeHover !== null} />
      {E2E && <E2EHooks />}
    </>
  );
}

/**
 * A rotatable 3D globe of clickable countries. It knows nothing about games or blogs: colours,
 * click handling and camera moves are all controlled through props.
 *
 * Renders client-side only (WebGL). In Next.js, load it with `next/dynamic` and `ssr: false`.
 */
export default function InteractiveGlobe({
  countryColors,
  onCountryClick,
  interactive = true,
  focus = null,
  hiddenBorders,
  initialView,
  showBorders = true,
  hoverHighlight = true,
  autoRotate = false,
  dragThresholdPx = 5,
  starCount = 2000,
  theme: themeOverrides,
  className,
  ariaLabel = "Interactive globe. Drag to rotate, scroll or pinch to zoom.",
  fallback = null,
  paused = false,
  children,
}: InteractiveGlobeProps) {
  const webgl = useWebGLSupport();
  const theme = useMemo(() => ({ ...DEFAULT_THEME, ...themeOverrides }), [themeOverrides]);

  // Read once: changing initialView after mount should not move the camera (use `focus` for that).
  const baseDistance = initialView?.distance ?? DEFAULT_DISTANCE;
  const [cameraPosition] = useState(() => {
    if (!initialView) return [0, 0, baseDistance] as const;
    const v = latLngToVector3(initialView.lat, initialView.lng, baseDistance);
    return [v.x, v.y, v.z] as const;
  });

  if (webgl === "unsupported") return <>{fallback}</>;

  return (
    <div
      className={className}
      style={{ position: "relative", width: "100%", height: "100%", background: theme.background }}
      role="group"
      aria-label={ariaLabel}
    >
      <GlobeErrorBoundary fallback={fallback}>
        <Canvas
          camera={{ position: cameraPosition, fov: 45, near: 0.1, far: 100 }}
          dpr={[1, 2]}
          frameloop={paused ? "never" : "always"}
          gl={{ antialias: true, alpha: false }}
          onCreated={({ gl }) => gl.setClearColor(theme.background, 1)}
        >
          <GlobeScene
            countryColors={countryColors}
            onCountryClick={onCountryClick}
            focus={focus}
            hiddenBorders={hiddenBorders}
            interactive={interactive}
            showBorders={showBorders}
            hoverHighlight={hoverHighlight}
            autoRotate={autoRotate}
            dragThresholdPx={dragThresholdPx}
            starCount={starCount}
            theme={theme}
            baseDistance={baseDistance}
          />
        </Canvas>
      </GlobeErrorBoundary>
      {children}
    </div>
  );
}
