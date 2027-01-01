import { useEffect, useRef, useState } from "react";
import { Download, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import InstallBottomSheet from "@/components/InstallBottomSheet";
import { cn } from "@/lib/utils";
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

export default function InstallButton({
  showGuide = false,
  className = "",
}) {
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

  const handleGuideOpen = () => {
    setCopied(false);
    setCopyError(false);
    setIntentError(false);
    setSheetOpen(true);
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
    <div className={cn("flex w-full flex-col items-center gap-3 sm:w-auto", className)}>
      {showGuide && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleGuideOpen}
          dir="rtl"
          className="w-full border-gray-300 bg-white/90 text-gray-900 hover:bg-white sm:w-auto"
        >
          <Smartphone className="size-4" />
          دليل التثبيت
        </Button>
      )}

      <Button
        type="button"
        size="sm"
        onClick={handleInstallClick}
        dir="rtl"
        className="w-full bg-yellow-500 text-gray-900 hover:bg-yellow-400 border-transparent sm:w-auto"
      >
        <Download className="size-4" />
        حمّل التطبيق الآن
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
    </div>
  );
}