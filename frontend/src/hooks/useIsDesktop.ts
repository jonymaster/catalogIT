import { useSyncExternalStore } from "react";

const desktop = window.matchMedia("(min-width: 48rem)");

function subscribeToLayout(onChange: () => void) {
  desktop.addEventListener("change", onChange);
  return () => desktop.removeEventListener("change", onChange);
}

export function useIsDesktop() {
  return useSyncExternalStore(subscribeToLayout, () => desktop.matches);
}
