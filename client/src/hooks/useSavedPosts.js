import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/clerk-react";
import { toast } from "sonner";
import apiRequest from "@/lib/apiRequest";

export const SAVED_POSTS_KEY = ["saved-posts"];

// يجلب قائمة الإعلانات المحفوظة للمستخدم الحالي (فقط عند تسجيل الدخول).
export function useSavedPostsQuery() {
  const { isLoaded, isSignedIn } = useAuth();
  return useQuery({
    queryKey: SAVED_POSTS_KEY,
    queryFn: async () => {
      const res = await apiRequest.get("/api/dashboard/saved");
      return res.data?.data || [];
    },
    enabled: isLoaded && isSignedIn,
    staleTime: 30_000,
  });
}

// مجموعة معرّفات الإعلانات المحفوظة — تُستخدم لمعرفة حالة القلب في البطاقات.
export function useSavedPostIds() {
  const { data, isLoading } = useSavedPostsQuery();
  const savedIds = useMemo(() => new Set((data || []).map((p) => p.id)), [data]);
  return { savedIds, isLoading };
}

// تبديل الحفظ/الإلغاء مع إبطال الكاش ومزامنة كل الصفحات بعد انتهاء الطلب.
export function useToggleSavedPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (postId) => {
      const res = await apiRequest.post(`/api/dashboard/saved/${postId}`);
      return res.data?.saved;
    },
    onMutate: async () => {
      // لا نعدّل قائمة الإعلانات المحفوظة بشكل متفائل: القيمة مخزّنة كأشياء
      // (posts) وليست كمعرّفات، فإضافة/حذف معرّف مباشرة يفسد شكل الكاش.
      // نعتمد على invalidate + refetch بعد انتهاء العملية لتحديث الحالة بدقة.
      await queryClient.cancelQueries({ queryKey: SAVED_POSTS_KEY });
      return undefined;
    },
    onError: (err) => {
      if (err?.response?.status === 403) {
        toast.error(err?.response?.data?.message || "لا يمكنك حفظ إعلانك الخاص");
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: SAVED_POSTS_KEY });
    },
  });
}