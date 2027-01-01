import { useState } from "react";
import { Check, Chrome, Copy, Info, Smartphone, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

const PROVIDER_LABELS = {
  facebook: "فيسبوك",
  instagram: "إنستغرام",
  tiktok: "تيك توك",
};

export default function InstallBottomSheet({
  open,
  onOpenChange,
  isInAppBrowser,
  inAppSource,
  isIos,
  isAndroid,
  copied,
  copyError,
  intentError,
  onOpenChrome,
  onCopyLink,
}) {
  const [tab, setTab] = useState(isIos ? "ios" : "android");
  const providerLabel = inAppSource ? PROVIDER_LABELS[inAppSource] : null;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[92dvh] rounded-t-2xl">
        <div dir="rtl" className="flex max-h-[92dvh] flex-col">
          <DrawerHeader className="flex-row items-start gap-3 px-5 pb-2 pt-6 text-right">
            <div className="flex-1">
              <DrawerTitle>تثبيت تطبيق  Souf Estate</DrawerTitle>
              <DrawerDescription className="mt-1.5 leading-6">
                {isInAppBrowser
                  ? `أنت داخل متصفح ${providerLabel}. التثبيت المباشر غير متاح من داخل المتصفح الداخلي، لذلك استخدم إحدى الطرق أدناه.`
                  : "للحصول على تجربة أفضل دون اتصال بالإنترنت، أضف التطبيق إلى شاشتك الرئيسية."}
              </DrawerDescription>
            </div>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="إغلاق النافذة"
              className="ring-offset-background focus-visible:ring-ring border-border hover:bg-muted mb-1 flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:ring-[3px] focus-visible:outline-none"
            >
              <X className="size-4" />
            </button>
          </DrawerHeader>

          <div className="overflow-y-auto px-4 pb-4">
            {isInAppBrowser && (
              <div className="bg-yellow-50 text-yellow-950 border-yellow-200 flex items-start gap-2 rounded-xl border p-3 text-sm dark:border-yellow-900/50 dark:bg-yellow-950/30 dark:text-yellow-100">
                <Info className="mt-0.5 size-4 shrink-0" />
                <p>
                  بعض المتصفحات الداخلية لا تفتح نوافذ التثبيت العادية. افتح
                  الرابط في Chrome أو Safari، ثم أضف التطبيق إلى الشاشة
                  الرئيسية.
                </p>
              </div>
            )}

            <Tabs
              value={tab}
              onValueChange={setTab}
              className="mt-4"
              dir="rtl"
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="android">
                  <Smartphone className="size-4" />
                  أندرويد
                </TabsTrigger>
                <TabsTrigger value="ios">
                  <Smartphone className="size-4" />
                  آيفون
                </TabsTrigger>
              </TabsList>

              <TabsContent value="android" className="pt-4">
                <ol className="text-muted-foreground space-y-2 text-sm leading-6">
                  <li>افتح هذه الصفحة في Chrome إن كنت داخل متصفح فيسبوك أو إنستغرام.</li>
                  <li>اضغط أيقونة القائمة ⋮ في أعلى Chrome.</li>
                  <li>
                    اختر «تثبيت التطبيق» إن كان متاحاً، أو «إضافة إلى الشاشة
                    الرئيسية».
                  </li>
                  <li>افتح التطبيق من الشاشة الرئيسية بعد التثبيت.</li>
                </ol>

                {isAndroid && isInAppBrowser ? (
                  <div className="mt-4 flex flex-col gap-2">
                    <Button
                      type="button"
                      className="w-full"
                      onClick={onOpenChrome}
                    >
                      <Chrome className="size-4" />
                      فتح في Chrome
                    </Button>
                    <p className="text-muted-foreground text-xs leading-5">
                      إذا لم تُفتح Chrome، استخدم «نسخ الرابط» وافتحه يدوياً في
                      Chrome.
                    </p>
                    {intentError && (
                      <p role="alert" className="text-destructive text-xs leading-5">
                        تعذّر فتح Chrome. يمكنك نسخ الرابط وفتحه في Chrome أولاً.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground mt-3 text-xs leading-5">
                    إذا كنت تستخدم Chrome، فقد يظهر خيار «تثبيت التطبيق» مباشرة
                    في قائمة ⋮.
                  </p>
                )}
              </TabsContent>

              <TabsContent value="ios" className="pt-4">
                <ol className="text-muted-foreground space-y-2 text-sm leading-6">
                  <li>
                    إذا كنت داخل متصفح فيسبوك أو إنستغرام، انسخ الرابط وافتحه
                    في Safari.
                  </li>
                  <li>اضغط زر المشاركة Share.</li>
                  <li>
                    اختر «إضافة إلى الشاشة الرئيسية» من قائمة المشاركة.
                  </li>
                  <li>اضغط «إضافة» لتأكيد إضافة التطبيق.</li>
                </ol>

                <p className="text-muted-foreground mt-3 text-xs leading-5">
                  إذا لم تظهر خيار «إضافة إلى الشاشة الرئيسية»، افتح هذه
                  الصفحة في Safari أولاً؛ بعض المتصفحات الداخلية لا تعرض
                  خيار الإضافة.
                </p>
              </TabsContent>
            </Tabs>

            <Button
              type="button"
              variant="outline"
              className="mt-4 w-full"
              onClick={onCopyLink}
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "تم نسخ الرابط" : "نسخ الرابط"}
            </Button>

            {copyError && (
              <p role="alert" className="text-destructive mt-2 text-xs leading-5">
                تعذّر نسخ الرابط. انسخه من شريط العنوان يدوياً.
              </p>
            )}

            <p className="text-muted-foreground mt-3 text-center text-[11px] leading-5">
                يمكنك إغلاق هذه النافذة في أي وقت.
              </p>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}