"use client";

import { Component, type ReactNode } from "react";

type Props = { fallback: ReactNode; children: ReactNode };
type State = { failed: boolean };

/**
 * Catches errors thrown while setting up the 3D scene, most often "Error creating WebGL
 * context" on a device that reports WebGL support but can't actually create a context (for
 * example when the GPU is blocklisted). Shows `fallback` instead of breaking the whole page.
 */
export class GlobeErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.error("The globe couldn't be drawn:", error);
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
