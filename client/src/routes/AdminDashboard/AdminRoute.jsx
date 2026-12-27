import { useUser, RedirectToSignIn } from "@clerk/clerk-react";
import { Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import apiRequest from "../../lib/apiRequest";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminRoute({ children }) {
  const { user, isLoaded, isSignedIn } = useUser();
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRole = async () => {
      try {
        const res = await apiRequest.get("/api/users/me");
        setRole(res.data.role);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (isLoaded && isSignedIn && user) fetchRole();
  }, [user, isLoaded, isSignedIn]);

  if (!isLoaded || loading) {
    return (
      <div
        role="status"
        aria-label="جاري التحقق من الصلاحيات"
        className="flex min-h-[50vh] items-center justify-center bg-gray-100 p-6 dark:bg-gray-950"
      >
        <div className="w-full max-w-xs space-y-3" aria-hidden="true">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </div>
    );
  }

  // Not logged in → redirect to Clerk sign-in
  if (!user) return <RedirectToSignIn />;

  // Logged in but not admin → redirect to home
  if (role !== "ADMIN") return <Navigate to="/" />;

  // Admin → render protected content
  return children;
}
