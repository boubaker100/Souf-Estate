import { Skeleton } from "@/components/ui/skeleton";

function Shimmer({ className = "", ...props }) {
  return (
    <span
      aria-hidden="true"
      className={`relative block overflow-hidden rounded-md bg-gray-200 dark:bg-gray-700 ${className}`}
      {...props}
    >
      <span className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/70 to-transparent" />
    </span>
  );
}

function CardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900"
    >
      <div className="aspect-[4/3] w-full">
        <Shimmer className="h-full w-full rounded-none" />
      </div>
      <div className="space-y-3 p-4">
        <Shimmer className="h-4 w-3/4" />
        <Shimmer className="h-3 w-1/2" />
        <div className="flex flex-wrap gap-2 pt-1">
          <Shimmer className="h-5 w-16 rounded-full" />
          <Shimmer className="h-5 w-16 rounded-full" />
          <Shimmer className="h-5 w-16 rounded-full" />
        </div>
        <div className="flex items-center justify-between gap-3 pt-2">
          <Shimmer className="h-4 w-20" />
          <Shimmer className="h-8 w-20 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function PropertyGridSkeleton({
  count = 6,
  className = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",
}) {
  return (
    <div role="status" aria-label="جاري التحميل" className={className}>
      {Array.from({ length: count }).map((_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}

export function SinglePageSkeleton() {
  return (
    <div
      role="status"
      aria-label="جاري تحميل الإعلان"
      className="min-h-screen bg-gray-100 dark:bg-gray-950"
    >
      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Shimmer className="h-7 w-32 rounded-md" />
            <Shimmer className="h-7 w-24 rounded-md" />
          </div>
          <Shimmer className="h-10 w-3/4 max-w-xl rounded-md" />
          <Shimmer className="h-4 w-64 max-w-full rounded-md" />
        </div>

        <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl sm:aspect-[21/9]">
          <Shimmer className="h-full w-full rounded-none" />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between gap-4">
              <Shimmer className="h-6 w-40 rounded-md" />
              <Shimmer className="h-8 w-24 rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="space-y-2 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
                >
                  <Shimmer className="h-4 w-3/4 rounded-md" />
                  <Shimmer className="h-3 w-1/2 rounded-md" />
                </div>
              ))}
            </div>
          </div>

          <aside className="space-y-4">
            <Shimmer className="h-6 w-32 rounded-md" />
            <Shimmer className="h-24 w-full rounded-xl" />
            <Shimmer className="h-4 w-full rounded-md" />
            <Shimmer className="h-4 w-5/6 rounded-md" />
            <Shimmer className="h-4 w-2/3 rounded-md" />
          </aside>
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton({ stats = 4 }) {
  return (
    <div role="status" aria-label="جاري التحميل" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Shimmer className="h-7 w-56 rounded-md" />
          <Shimmer className="h-4 w-72 max-w-full rounded-md" />
        </div>
        <Shimmer className="h-10 w-32 rounded-xl" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: stats }).map((_, index) => (
          <div
            key={index}
            className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-900"
          >
            <Shimmer className="h-4 w-24 rounded-md" />
            <Shimmer className="h-8 w-32 rounded-md" />
            <Shimmer className="h-4 w-40 rounded-md" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-64 rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
          <Shimmer className="h-full w-full rounded-none" />
        </div>
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-900">
          <Shimmer className="h-5 w-32 rounded-md" />
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <Shimmer className="h-4 w-28 rounded-md" />
              <Shimmer className="h-4 w-16 rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div
      role="status"
      aria-label="جاري تحميل بيانات الإعلان"
      className="min-h-screen bg-gray-100 px-4 py-8 dark:bg-gray-950 sm:px-6 lg:px-8"
    >
      <div className="mx-auto w-full max-w-7xl space-y-8">
        <div className="flex items-center gap-3">
          <Shimmer className="h-10 w-10 rounded-full" />
          <div className="space-y-2">
            <Shimmer className="h-7 w-72 rounded-md" />
            <Shimmer className="h-4 w-96 max-w-full rounded-md" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            {[0, 1, 2].map((section) => (
              <div
                key={section}
                className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-900"
              >
                <Shimmer className="h-5 w-48 rounded-md" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Shimmer className="h-11 w-full rounded-xl" />
                  <Shimmer className="h-11 w-full rounded-xl" />
                </div>
              </div>
            ))}
          </div>

          <aside className="space-y-4">
            <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-900">
              <Shimmer className="h-5 w-32 rounded-md" />
              <Shimmer className="h-20 w-full rounded-xl" />
              <Shimmer className="h-10 w-full rounded-xl" />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function CommentsSkeleton({ count = 3 }) {
  return (
    <div role="status" aria-label="جاري تحميل التعليقات" className="space-y-5">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex items-start gap-3">
          <Shimmer className="h-9 w-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="space-y-2 rounded-2xl border border-gray-100 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
              <div className="flex items-center justify-between gap-4">
                <Shimmer className="h-4 w-24 rounded-md" />
                <Shimmer className="h-3 w-16 rounded-md" />
              </div>
              <Shimmer className="h-3 w-full rounded-md" />
              <Shimmer className="h-3 w-5/6 rounded-md" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-label="جاري التحميل"
      className="min-h-screen bg-gray-100 dark:bg-gray-950"
    >
      <div className="h-16 w-full border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <Shimmer className="h-full w-full rounded-none" />
      </div>
      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8">
        <Shimmer className="h-10 w-72 rounded-md" />
        <div className="aspect-[16/8] w-full overflow-hidden rounded-2xl">
          <Shimmer className="h-full w-full rounded-none" />
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

export { Skeleton, Shimmer };