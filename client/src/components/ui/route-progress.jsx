import { useEffect, useState } from "react";

export default function RouteProgress({ router }) {
  const [navigation, setNavigation] = useState(() => router.state.navigation);

  useEffect(() => {
    const unsubscribe = router.subscribe(() => {
      setNavigation(router.state.navigation);
    });
    return unsubscribe;
  }, [router]);

  const isLoading =
    navigation?.state === "loading" || navigation?.state === "submitting";

  return (
    <div
      role="progressbar"
      aria-label="تقدم التنقل"
      aria-busy={isLoading}
      aria-hidden={!isLoading}
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-transparent"
    >
      <div
        className={`h-full w-1/3 bg-yellow-500 transition-opacity duration-200 ${
          isLoading ? "animate-route-progress opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}