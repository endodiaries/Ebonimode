/// <reference types="react/experimental" />
import { ViewTransition, type ReactNode } from "react";

/**
 * The root template only sees the "account" section change, not Sign in -> Create account, so this
 * one re-mounts for each account page: the same soft crossfade as everywhere, and for the switch
 * between Sign in and Create account a sideways slide in the direction of the tab chosen.
 */
export default function AccountTemplate({ children }: { children: ReactNode }) {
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
