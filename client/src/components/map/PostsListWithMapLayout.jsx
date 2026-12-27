import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { MapPin, ChevronRight, ChevronLeft } from "lucide-react";
import PropertyCard from "./PropertyCard";
import PostsMap from "./PostsMap";
import { PropertyGridSkeleton } from "@/components/ui/page-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

// نرسم نسخة واحدة فقط (سطح مكتب أو هاتف) بدل رسم الاثنتين وإخفاء إحداهما بالـ CSS
function useIsDesktop() {
  const query = "(min-width: 1024px)";
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = (e) => setIsDesktop(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}

// ترقيم الصفحات (مدمج هنا، عربي RTL، بدون أي اعتماد على ملفات أخرى)
function Pagination({ currentPage, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  const set = new Set([1, totalPages]);
  for (let i = -1; i <= 1; i++) {
    const p = currentPage + i;
    if (p > 1 && p < totalPages) set.add(p);
  }
  const pages = [...set].sort((a, b) => a - b);

  const base =
    "min-w-9 h-9 px-3 inline-flex items-center justify-center rounded-lg border text-sm font-semibold transition-colors";
  const idle = "bg-white border-gray-200 text-gray-700 hover:border-yellow-400";
  const active = "bg-yellow-500 border-yellow-500 text-black";
  const off = "opacity-40 pointer-events-none";

  return (
    <nav dir="rtl" className="mt-6 flex items-center justify-center gap-1.5 flex-wrap" aria-label="ترقيم الصفحات">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className={`${base} ${idle} gap-1 ${currentPage === 1 ? off : ""}`}
      >
        <ChevronRight className="w-4 h-4" /> السابق
      </button>

      {pages.map((p, i) => (
        <span key={p} className="contents">
          {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 text-gray-400">…</span>}
          <button
            onClick={() => p !== currentPage && onPageChange(p)}
            aria-current={p === currentPage ? "page" : undefined}
            className={`${base} ${p === currentPage ? active : idle}`}
          >
            {p}
          </button>
        </span>
      ))}

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className={`${base} ${idle} gap-1 ${currentPage === totalPages ? off : ""}`}
      >
        التالي <ChevronLeft className="w-4 h-4" />
      </button>
    </nav>
  );
}

export default function PostsListWithMap({
  posts, // عقارات الصفحة الحالية (للكاردات)
  mapPosts, // كل العقارات المفلترة (للخريطة)
  loading,
  singlePost,
  pagination, // { page, totalPages, total }
  onPageChange, // (page) => void
}) {
  const pagePosts = singlePost ? [singlePost] : posts || [];
  const markers = singlePost ? [singlePost] : mapPosts || pagePosts;

  const isDesktop = useIsDesktop();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedPost, setSelectedPost] = useState(null);
  const [pendingScrollPost, setPendingScrollPost] = useState(null);

  const listTopRef = useRef(null);

  const pageKey = pagePosts.map((p) => p.id).join(",");
  const markersKey = markers.map((p) => p.id).join(",");

  // عند تغيير الصفحة أو الفلتر: العودة لأول كارد
  useEffect(() => {
    setCurrentIndex(0);
  }, [pageKey]);

  // إلغاء التحديد إذا اختفى العقار من نتائج الفلترة
  useEffect(() => {
    if (selectedPost && !markers.some((p) => p.id === selectedPost.id)) {
      setSelectedPost(null);
    }
  }, [markersKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // When a marker click targets a post on another page: switch pages, then scroll to the card.
  useEffect(() => {
    if (!pendingScrollPost) return;
    if (!pagination?.totalPages) return;

    const targetId = pendingScrollPost.id;
    let attempts = 0;
    const MAX_ATTEMPTS = 25; // ~2.5s total (25 * 100ms)
    const INTERVAL_MS = 100;

    const tryScroll = () => {
      const el = document.querySelector(`[data-post-id="${targetId}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        setSelectedPost(pendingScrollPost);
        setPendingScrollPost(null);
        return true;
      }
      return false;
    };

    if (tryScroll()) return;

    const timer = setInterval(() => {
      attempts += 1;
      if (tryScroll()) return;
      if (attempts >= MAX_ATTEMPTS) {
        clearInterval(timer);
        setPendingScrollPost(null);
      }
    }, INTERVAL_MS);

    return () => clearInterval(timer);
  }, [pendingScrollPost, pagination?.page]);

  const total = pagePosts.length;
  const safeIndex = Math.min(currentIndex, Math.max(total - 1, 0));
  const nextCard = () => setCurrentIndex((i) => (i + 1) % total);
  const prevCard = () => setCurrentIndex((i) => (i - 1 + total) % total);

  const handleMarkerClick = (post) => {
    const fullList = mapPosts || posts || [];
    const idx = fullList.findIndex((p) => p.id === post.id);
    if (idx === -1) {
      setSelectedPost(post);
      return;
    }

    // Already on the current page? Just scroll to the card.
    const onCurrentPage = pagePosts.some((p) => p.id === post.id);
    if (onCurrentPage) {
      setSelectedPost(post);
      setPendingScrollPost(post);
      return;
    }

    // Compute target page (1-based, matching Pagination indexing).
    // pageSize is derived exactly, not guessed from (total / totalPages):
    //   - non-last page: pagePosts.length === pageSize (always full)
    //   - last page, totalPages > 1: pageSize = (fullList.length - pagePosts.length) / (totalPages - 1)
    //   - single page: pageSize = fullList.length
    let pageSize;
    if (!pagination?.totalPages || pagination.totalPages === 1) {
      pageSize = fullList.length;
    } else if (pagination.page < pagination.totalPages) {
      pageSize = pagePosts.length;
    } else {
      pageSize = Math.ceil(
        (fullList.length - pagePosts.length) / (pagination.totalPages - 1)
      );
    }
    pageSize = Math.max(1, pageSize);
    const targetPage = Math.floor(idx / pageSize) + 1;

    if (pagination?.page !== targetPage) {
      setPendingScrollPost(post);
      onPageChange?.(targetPage);
    } else {
      setSelectedPost(post);
      setPendingScrollPost(post);
    }
  };

  const handlePageChange = (page) => {
    onPageChange?.(page);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  };

  const foundCount = pagination?.total ?? total;

  return (
    <motion.div initial="hidden" animate="visible" variants={containerVariants} className="space-y-6">
      {/* رأس الصفحة */}
      <motion.div variants={itemVariants} className="space-y-4 m-6">
        <div className="flex items-center gap-3">
          <MapPin className="w-8 h-8 text-yellow-500" />
          <div>
            <h2 className="text-3xl font-bold text-gray-900">العقارات المتاحة</h2>
            <div className="text-gray-600 mt-1">
              {loading && total === 0 ? (
                <Skeleton className="h-4 w-40" />
              ) : (
                <>
                  وجدنا <span className="font-bold text-yellow-600">{foundCount}</span> عقارات طابق بحثك
                </>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {pendingScrollPost && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[999] bg-black/80 text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-lg"
        >
          <span
            className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
          />
          <span className="text-sm">جاري الانتقال إلى الإعلان...</span>
        </div>
      )}

      <motion.div variants={itemVariants} className="space-y-6 px-2 sm:px-6">
        {/* الخريطة: عرض كامل (كل العقارات المفلترة) */}
        <div className="w-full h-[550px] sm:h-[450px] lg:h-[500px]">
          <div className="rounded-2xl w-full h-full overflow-hidden shadow-lg border border-gray-100">
            <PostsMap posts={markers} className="h-full" onMarkerClick={handleMarkerClick} />
          </div>
        </div>

        {/* الكاردات (صفحة واحدة) */}
        <div ref={listTopRef} className="scroll-mt-24">
          {total === 0 ? (
            loading ? (
              <PropertyGridSkeleton
                count={6}
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6"
              />
            ) : (
              <EmptyState />
            )
          ) : (
            <div className={loading ? "opacity-60 pointer-events-none transition-opacity" : "transition-opacity"}>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
                {pagePosts.map((post) => (
                  <motion.div
                    key={post.id}
                    data-post-id={post.id}
                    className={`rounded-xl shadow-sm transition-all duration-300 ${
                      selectedPost?.id === post.id
                        ? "ring-2 ring-yellow-400 ring-offset-2"
                        : ""
                    }`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <PropertyCard post={post} />
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {!singlePost && pagination && (
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
            />
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
      <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-3" />
      <p className="text-lg font-semibold text-gray-800">لم نجد أي عقارات مطابقة</p>
      <p className="text-gray-500 text-sm mt-1">حاول تغيير معايير أو نطاق البحث في الخريطة</p>
    </div>
  );
}