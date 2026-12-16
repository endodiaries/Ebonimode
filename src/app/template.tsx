/// <reference types="react/experimental" />
import { ViewTransition, type ReactNode } from "react";

/**
 * Soft crossfade with a small upward slide between routes (animations in globals.css). Moving
 * between Sign in and Create account (owner, 16 Dec 2026) slides the form sideways instead, in the
 * direction of the tab chosen, while the switch above stays put and its underline glides across.
 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={{ "auth-forward": "auth-forward", "auth-back": "auth-back", default: "page-in" }}
      exit={{ "auth-forward": "auth-forward", "auth-back": "auth-back", default: "page-out" }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
