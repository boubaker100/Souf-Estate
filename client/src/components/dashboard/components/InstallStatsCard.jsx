import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import apiRequest from "@/lib/apiRequest";

const EMPTY = {
  install_click: 0,
  install_accepted: 0,
  app_installed: 0,
};

export function InstallStatsCard() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-install-stats"],
    queryFn: async () => {
      const res = await apiRequest.get("/api/admin/install-stats");
      return res.data?.data ?? res.data ?? EMPTY;
    },
    staleTime: 60_000,
  });

  const stats = data ?? EMPTY;

  const items = [
    { key: "install_click", label: "عدد النقرات على زر التثبيت" },
    { key: "install_accepted", label: "عدد مرات القبول" },
    { key: "app_installed", label: "عدد التثبيتات الفعلية" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>تثبيت التطبيق</CardTitle>
        <CardDescription>
          عدد النقرات على زر التثبيت والقبول والتثبيت الفعلي
        </CardDescription>
      </CardHeader>

      <div className="grid grid-cols-1 gap-3 px-4 pb-4 sm:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.key}
            className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900/40"
          >
            <p className="text-xs text-muted-foreground">{item.label}</p>
            {isLoading ? (
              <Skeleton className="mt-1 h-6 w-16" />
            ) : (
              <p
                className="text-2xl font-bold tabular-nums"
                dir="ltr"
              >
                {stats[item.key] ?? 0}
              </p>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

export default InstallStatsCard;