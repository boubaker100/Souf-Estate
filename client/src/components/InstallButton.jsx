import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import InstallBottomSheet from "@/components/InstallBottomSheet";
import {
  buildChromeIntentUrl,
  useInstallPrompt,
} from "../hooks/useInstallPrompt";

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy copy path for insecure contexts/webviews.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export default function InstallButton() {
  const {
    isInstalled,
    isInAppBrowser,
    inAppSource,
    isIos,
    isAndroid,
    promptInstall,
  } = useInstallPrompt();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [intentError, setIntentError] = useState(false);
  const copyTimeoutRef = useRef(null);

  useEffect(
    () => () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    },
    [],
  );

  if (isInstalled) return null;

  const handleOpenChange = (nextOpen) => {
    setSheetOpen(nextOpen);
    if (!nextOpen) {
      setCopied(false);
      setCopyError(false);
      setIntentError(false);
    }
  };

  const handleInstallClick = async () => {
    setCopied(false);
    setCopyError(false);
    setIntentError(false);

    const result = await promptInstall();
    if (result.outcome === "fallback") {
      setSheetOpen(true);
    }
  };

  const handleOpenChrome = () => {
    try {
      window.location.href = buildChromeIntentUrl();
    } catch {
      setIntentError(true);
    }
  };

  const handleCopyLink = async () => {
    setCopyError(false);
    const copiedOk = await copyText(window.location.href);

    if (copiedOk) {
      setCopied(true);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000);
    } else {
      setCopied(false);
      setCopyError(true);
    }
  };

  return (
    <>
      <Button
        type="button"
        size="default"
        onClick={handleInstallClick}
        dir="rtl"
        className="group h-9 max-w-full gap-2 rounded-full border border-white/80 bg-[#0b0b0c] px-3 text-xs font-semibold text-white shadow-lg shadow-black/25 transition-all hover:border-white hover:bg-[#151517] hover:shadow-xl focus-visible:ring-yellow-400/70 active:scale-[0.99] sm:h-10 sm:px-4 sm:text-sm"
      >
        <Download className="size-4 shrink-0 text-amber-400 transition-transform group-hover:-translate-y-0.5" />
        <span className="text-white">حمّل التطبيق الآن</span>
      </Button>

      <InstallBottomSheet
        open={sheetOpen}
        onOpenChange={handleOpenChange}
        isInAppBrowser={isInAppBrowser}
        inAppSource={inAppSource}
        isIos={isIos}
        isAndroid={isAndroid}
        copied={copied}
        copyError={copyError}
        intentError={intentError}
        onOpenChrome={handleOpenChrome}
        onCopyLink={handleCopyLink}
      />
    </>
  );
}