import { useInstallPrompt } from "../hooks/useInstallPrompt";
import { Button } from "@/components/ui/button";

export default function InstallButton() {
  const { canPrompt, isInstalled, promptInstall } = useInstallPrompt();

  if (!canPrompt || isInstalled) return null;

  return (
    <Button
      type="button"
      size="sm"
      onClick={promptInstall}
      dir="rtl"
      className="bg-yellow-500 text-gray-900 hover:bg-yellow-400 border-transparent"
    >
      تثبيت التطبيق
    </Button>
  );
}