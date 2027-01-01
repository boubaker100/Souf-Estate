import { useCallback, useEffect, useRef, useState } from "react";
import apiRequest from "../lib/apiRequest.js";

const TRACKED_EVENTS = new Set([
  "install_click",
  "install_accepted",
  "app_installed",
]);

const IN_APP_PATTERNS = [
  { source: "facebook", pattern: /FBAN|FBAV|FB_IAB|FB4A/i },
  { source: "instagram", pattern: /Instagram/i },
  { source: "tiktok", pattern: /TikTok|musical_ly|BytedanceWebview/i },
];

/**
 * Detect the in-app browser that owns the current User-Agent.
 * Facebook's webviews expose FBAN/FBAV/FB_IAB/FB4A; Instagram exposes
 * "Instagram"; TikTok exposes TikTok/musical_ly/BytedanceWebview.
 */
export function getInAppSource(userAgent = "") {
  const value = String(userAgent || "");
  return IN_APP_PATTERNS.find(({ pattern }) => pattern.test(value))?.source ?? null;
}

export function getIsIos(userAgent = "", platform = "") {
  if (/iPad|iPhone|iPod/i.test(userAgent)) return true;
  // iPadOS 13+ reports a Mac desktop platform but keeps touch points.
  return platform === "MacIntel" && typeof navigator !== "undefined" && navigator.maxTouchPoints > 1;
}

export function getPlatformInfo(userAgent = "") {
  const value = String(userAgent || "");
  const isIos = getIsIos(
    value,
    typeof navigator === "undefined" ? "" : navigator.platform,
  );
  const isAndroid = /Android/i.test(value);

  return {
    isIos,
    isAndroid,
    platform: isIos ? "ios" : isAndroid ? "android" : "desktop",
  };
}

export function getInAppInfo(userAgent = "") {
  const inAppSource = getInAppSource(userAgent);
  return {
    inAppSource,
    isInAppBrowser: Boolean(inAppSource),
  };
}

export function detectEnvironment() {
  if (typeof window === "undefined") {
    return {
      isIos: false,
      isAndroid: false,
      platform: "desktop",
      inAppSource: null,
      isInAppBrowser: false,
      isStandalone: false,
    };
  }

  const userAgent = navigator.userAgent || "";
  const platformInfo = getPlatformInfo(userAgent);
  const inAppInfo = getInAppInfo(userAgent);
  const isStandalone =
    (typeof window.matchMedia === "function" &&
      window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true;

  return {
    ...platformInfo,
    ...inAppInfo,
    isStandalone,
  };
}

export function getTrackingContext(environment = detectEnvironment()) {
  return {
    source_context: environment.isInAppBrowser ? "webview" : "browser",
    in_app_provider: environment.inAppSource || "none",
    platform: environment.platform,
  };
}

/**
 * Build an Android intent:// URL that hands the current page to Chrome.
 * The encoded URL is also passed as browser_fallback_url for webviews that
 * do not understand the intent URI.
 */
export function buildChromeIntentUrl(
  rawUrl = typeof window === "undefined" ? "" : window.location.href,
) {
  const url = new URL(rawUrl);
  const fallback = encodeURIComponent(url.toString());
  return `intent://${url.host}${url.pathname || "/"}${url.search}${url.hash}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
}

/**
 * Tracks PWA install lifecycle:
 *  - beforeinstallprompt -> deferred prompt / native prompt
 *  - prompt() + userChoice -> install_click / install_accepted
 *  - appinstalled -> app_installed
 *  - in-app browsers or no prompt -> one install_click and a UI fallback
 *
 * install_click carries source_context, in_app_provider and platform so the
 * backend can separate WebView events from direct browser events.
 */
export function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [canPromptInstall, setCanPromptInstall] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [inAppSource, setInAppSource] = useState(null);
  const [isIos, setIsIos] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [platform, setPlatform] = useState("desktop");

  const installedRef = useRef(false);
  const clickTrackedRef = useRef(false);
  const environmentRef = useRef(null);

  const updateEnvironment = useCallback(() => {
    const environment = detectEnvironment();
    environmentRef.current = environment;
    setIsInAppBrowser(environment.isInAppBrowser);
    setInAppSource(environment.inAppSource);
    setIsIos(environment.isIos);
    setIsAndroid(environment.isAndroid);
    setIsStandalone(environment.isStandalone);
    setPlatform(environment.platform);

    if (environment.isStandalone) {
      installedRef.current = true;
      setIsInstalled(true);
      setDeferredPrompt(null);
      setCanPromptInstall(false);
    }

    return environment;
  }, []);

  const trackEvent = useCallback(
    (event, context) => {
      if (!TRACKED_EVENTS.has(event)) return;
      apiRequest
        .post("/api/analytics/install", { event, ...context })
        .catch(() => {});
    },
    [],
  );

  // One install_click per page session/attempt. This prevents duplicates when
  // the user dismisses the native prompt, retries from the sheet, or opens the
  // sheet more than once. Opening Chrome creates a new document, where the
  // browser click is tracked normally.
  const trackInstallClick = useCallback(
    (context) => {
      if (clickTrackedRef.current) return;
      clickTrackedRef.current = true;
      trackEvent("install_click", context);
    },
    [trackEvent],
  );

  const handleBeforeInstallPrompt = useCallback((event) => {
    event.preventDefault();
    const environment = environmentRef.current ?? detectEnvironment();
    environmentRef.current = environment;
    setDeferredPrompt(event);
    setCanPromptInstall(!environment.isInAppBrowser && !environment.isStandalone);
  }, []);

  const handleAppInstalled = useCallback(() => {
    installedRef.current = true;
    setIsInstalled(true);
    setDeferredPrompt(null);
    setCanPromptInstall(false);
    trackEvent("app_installed", getTrackingContext(environmentRef.current ?? detectEnvironment()));
  }, [trackEvent]);

  useEffect(() => {
    updateEnvironment();

    const standaloneQuery = window.matchMedia
      ? window.matchMedia("(display-mode: standalone)")
      : null;
    const handleStandaloneChange = () => updateEnvironment();

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    standaloneQuery?.addEventListener?.("change", handleStandaloneChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      standaloneQuery?.removeEventListener?.("change", handleStandaloneChange);
    };
  }, [updateEnvironment, handleBeforeInstallPrompt, handleAppInstalled]);

  const promptInstall = useCallback(async () => {
    if (isInstalled || installedRef.current) {
      return { outcome: "already-installed" };
    }

    const environment = environmentRef.current ?? detectEnvironment();
    environmentRef.current = environment;
    const context = getTrackingContext(environment);

    // In-app browsers must not call prompt(); their WebViews generally do not
    // implement it and the intent/manual flow is the supported path.
    if (environment.isInAppBrowser) {
      trackInstallClick(context);
      return { outcome: "fallback", context, reason: "in-app-browser" };
    }

    if (deferredPrompt) {
      trackInstallClick(context);

      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        setCanPromptInstall(false);

        if (outcome === "accepted") {
          trackEvent("install_accepted", context);
          return { outcome: "accepted" };
        }
        return { outcome: "dismissed" };
      } catch (error) {
        setDeferredPrompt(null);
        setCanPromptInstall(false);
        return { outcome: "dismissed", error };
      }
    }

    // No native prompt (iOS Safari, unsupported browser, or prompt not fired
    // yet). Show the manual/intent sheet instead of failing silently.
    trackInstallClick(context);
    return { outcome: "fallback", context, reason: "no-prompt" };
  }, [deferredPrompt, isInstalled, trackInstallClick, trackEvent]);

  const installFlow = isInstalled
    ? "installed"
    : isInAppBrowser
      ? isIos
        ? "ios-manual"
        : "android-intent"
      : canPromptInstall
        ? "native-prompt"
        : isIos
          ? "ios-manual"
          : "manual";

  return {
    canPrompt: canPromptInstall,
    canPromptInstall,
    isInstalled,
    isInAppBrowser,
    inAppSource,
    isIos,
    isAndroid,
    isStandalone,
    platform,
    installFlow,
    promptInstall,
  };
}

export default useInstallPrompt;