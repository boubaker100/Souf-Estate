import { useCallback, useEffect, useRef, useState } from "react";
import apiRequest from "../lib/apiRequest.js";

const TRACKED_EVENTS = new Set([
  "install_click",
  "install_accepted",
  "app_installed",
]);

/**
 * Tracks PWA install lifecycle:
 *  - beforeinstallprompt  -> canPrompt
 *  - prompt() + userChoice -> install_click / install_accepted
 *  - appinstalled        -> app_installed
 */
export function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [canPrompt, setCanPrompt] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const installedRef = useRef(false);

  const track = useCallback((event) => {
    if (!TRACKED_EVENTS.has(event)) return;
    // Fire-and-forget: never block the install prompt on analytics.
    apiRequest.post("/api/analytics/install", { event }).catch(() => {});
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
      setCanPrompt(true);
    };

    const handleAppInstalled = () => {
      installedRef.current = true;
      setDeferredPrompt(null);
      setCanPrompt(false);
      setIsInstalled(true);
      track("app_installed");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    if (isStandalone) {
      setCanPrompt(false);
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [track]);

  const promptInstall = useCallback(async () => {
    if (isInstalled || installedRef.current) {
      return { outcome: "already-installed" };
    }
    if (!deferredPrompt) {
      return { outcome: "unavailable" };
    }

    // 1) Click: track BEFORE opening the prompt, without awaiting it.
    track("install_click");

    try {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      setCanPrompt(false);

      // 2) Acceptance: track after reading the user's choice.
      if (outcome === "accepted") {
        track("install_accepted");
        return { outcome: "accepted" };
      }
      return { outcome: "dismissed" };
    } catch (error) {
      setDeferredPrompt(null);
      setCanPrompt(false);
      return { outcome: "dismissed", error };
    }
  }, [deferredPrompt, isInstalled, track]);

  return { canPrompt, isInstalled, promptInstall };
}

export default useInstallPrompt;