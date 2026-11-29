"use client";

import { useEffect } from "react";
// Registriert den "beforeinstallprompt"-Listener schon beim ersten Laden (für den Installieren-Button)
import "@/lib/install";

/** Registriert den Service Worker – einmal im Root-Layout eingebunden. */
export function PwaSetup() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
  }, []);
  return null;
}
