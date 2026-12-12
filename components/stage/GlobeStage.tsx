"use client";

import dynamic from "next/dynamic";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { GlobeFocus, InteractiveGlobeProps, LatLng } from "@/components/globe/types";

// Loaded in its own chunk after the page appears, so no page waits for the 3D globe.
const Globe = dynamic(() => import("@/components/globe/InteractiveGlobe"), {
  ssr: false,
  loading: () => null,
});

/** What a page asks of the shared globe. */
export type StageGlobeProps = Omit<
  InteractiveGlobeProps,
  "initialView" | "className" | "children" | "paused"
> & {
  /**
   * Where the camera starts if this is the first page opened. Later pages keep the globe turned
   * as it is and only ease the zoom back to the default.
   */
  view: LatLng;
  /** Darken the globe so text on top stays readable (the home page). Fades in and out. */
  dimmed?: boolean;
  /** Purely decorative: clicks and drags go to the page, and screen readers skip the globe. */
  passive?: boolean;
};

type Token = object;

type GlobeSettings = Omit<StageGlobeProps, "view" | "dimmed" | "passive">;
type StageSettings = { globe: GlobeSettings; dimmed: boolean; passive: boolean };

type StageApi = {
  claim: (token: Token) => void;
  release: (token: Token) => void;
  update: (token: Token, props: StageGlobeProps) => void;
};

type StageState = {
  /** The page currently using the globe; null hides it (e.g. the 404 page). */
  owner: Token | null;
  /** The owner's globe settings, kept while hidden so the globe isn't rebuilt. */
  props: StageSettings | null;
  /** Owner whose `view` the camera has already been sent to. */
  viewedBy: Token | null;
  /** The zoom reset for the current page (null on the very first page). */
  viewFocus: GlobeFocus | null;
  /** Where the globe was first created. Only read once, when it mounts. */
  initialView: LatLng | null;
};

const StageContext = createContext<StageApi | null>(null);

const EMPTY: StageState = {
  owner: null,
  props: null,
  viewedBy: null,
  viewFocus: null,
  initialView: null,
};

/**
 * Holds the one globe the whole site shares. It sits in the root layout, behind every page, so
 * it survives navigation: moving from the home page into a mode (and between rounds) keeps the
 * same globe, turned the same way, and only eases the zoom back to the default.
 *
 * Pages control it with {@link useStageGlobe}. When no page does, it's hidden and paused.
 */
export function GlobeStage({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StageState>(EMPTY);

  const api = useMemo<StageApi>(
    () => ({
      claim: (token) => setState((s) => ({ ...s, owner: token })),
      release: (token) => setState((s) => (s.owner === token ? { ...s, owner: null } : s)),
      update: (token, { view, dimmed = false, passive = false, ...globe }) =>
        setState((s) => {
          if (s.owner !== token) return s;
          const props = { globe, dimmed, passive };
          if (s.viewedBy === token) return { ...s, props };
          // A new page: the first one ever sets where the globe starts; later ones keep the
          // direction and ease the zoom back to the default (a new object each time).
          const first = s.initialView === null;
          return {
            ...s,
            props,
            viewedBy: token,
            initialView: first ? view : s.initialView,
            viewFocus: first ? null : { zoom: "default" },
          };
        }),
    }),
    [],
  );

  const { props, owner } = state;
  const hidden = owner === null;

  return (
    <StageContext.Provider value={api}>
      {props && state.initialView && (
        <div
          className={`fixed inset-0 ${hidden ? "invisible" : ""} ${props.passive ? "pointer-events-none" : ""}`}
          aria-hidden={hidden || props.passive ? true : undefined}
          data-testid="globe-stage"
        >
          <StageGlobe
            globe={props.globe}
            passive={props.passive}
            initialView={state.initialView}
            viewFocus={state.viewFocus}
            hidden={hidden}
          />
          <div
            className={`pointer-events-none absolute inset-0 bg-linear-to-b from-black/80 via-black/55 to-black/90 transition-opacity duration-700 motion-reduce:transition-none ${
              props.dimmed && !hidden ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>
      )}
      {children}
    </StageContext.Provider>
  );
}

function StageGlobe({
  globe,
  passive,
  initialView,
  viewFocus,
  hidden,
}: {
  globe: GlobeSettings;
  passive: boolean;
  initialView: LatLng;
  viewFocus: GlobeFocus | null;
  hidden: boolean;
}) {
  const { focus, fallback, interactive, ...rest } = globe;
  return (
    <Globe
      {...rest}
      initialView={initialView}
      // The page's own camera moves win; otherwise keep the page-change zoom reset.
      focus={focus ?? viewFocus}
      interactive={!passive && interactive !== false}
      paused={hidden}
      fallback={hidden ? null : fallback}
    />
  );
}

/**
 * Puts the shared globe behind this page and sets what it shows. Pass the props on every
 * render, as you would to `<InteractiveGlobe>`; the globe follows them. When the page unmounts
 * the globe hides, unless the next page takes it over (which is what normally happens).
 */
export function useStageGlobe(props: StageGlobeProps) {
  const stage = useContext(StageContext);
  if (!stage) throw new Error("useStageGlobe must be used inside <GlobeStage>.");
  const [token] = useState<Token>(() => ({}));

  useEffect(() => {
    stage.claim(token);
    return () => stage.release(token);
  }, [stage, token]);

  const update = useCallback((p: StageGlobeProps) => stage.update(token, p), [stage, token]);
  useEffect(() => {
    update(props);
  });
}
