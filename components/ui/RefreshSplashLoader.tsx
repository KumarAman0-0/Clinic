"use client";

import { useEffect, useState } from "react";
import { StethoscopeLoader } from "@/components/ui/StethoscopeLoader";

/**
 * Full-screen stethoscope loading overlay shown once on every browser refresh /
 * initial hard load. Does NOT re-trigger on client-side <Link> navigations.
 */
export function RefreshSplashLoader() {
  const [phase, setPhase] = useState<"visible" | "fading" | "hidden">("visible");

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const holdMs = prefersReduced ? 320 : 1200;
    const fadeMs = prefersReduced ? 180 : 320;

    const fadeTimer = window.setTimeout(() => {
      setPhase("fading");
    }, holdMs);

    const hideTimer = window.setTimeout(() => {
      setPhase("hidden");
    }, holdMs + fadeMs);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (phase === "hidden") {
    return null;
  }

  return (
    <div
      aria-busy={phase === "visible"}
      className={`print-hide fixed inset-0 z-[100] flex min-h-dvh items-center justify-center bg-canvas px-4 transition-opacity duration-300 ease-out ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <StethoscopeLoader size={104} label="Loading…" />
    </div>
  );
}
