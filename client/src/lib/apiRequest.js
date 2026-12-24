import axios from "axios";

const apiRequest = axios.create({
  // في Vercel نستخدم رابط Render، ومحلياً نستخدم Vite Proxy
  baseURL: import.meta.env.VITE_API_URL || "",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 60000,
});

// ── In-memory Clerk JWT cache with single-flight deduplication ──
// The session JWT lives ~60s. Reusing a cached token avoids calling
// Clerk's /tokens endpoint on every API request.
let tokenCache = { token: null, expiresAt: 0, sessionId: null };
let pendingTokenPromise = null;

function decodeJwtExp(token) {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    let payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    while (payload.length % 4) payload += "=";
    const json = atob(payload);
    const parsed = JSON.parse(json);
    return typeof parsed.exp === "number" ? parsed.exp : null;
  } catch {
    return null;
  }
}

// ✅ إضافة Clerk Bearer Token لكل طلب
apiRequest.interceptors.request.use(
  async (config) => {
    try {
      if (typeof window !== "undefined" && window.Clerk?.session) {
        const currentSessionId = window.Clerk.session.id ?? null;
        // Invalidate cache if the session changed (e.g. user switched accounts)
        if (tokenCache.sessionId !== currentSessionId) {
          tokenCache = { token: null, expiresAt: 0, sessionId: null };
          pendingTokenPromise = null;
        }
        let token = tokenCache.token;
        // Reuse cached token if still valid (10s safety buffer)
        if (!token || Date.now() >= tokenCache.expiresAt - 10000) {
          // Single-flight: reuse in-flight promise if one exists
          if (!pendingTokenPromise) {
            pendingTokenPromise = (async () => {
              try {
                const t = await window.Clerk.session.getToken();
                if (t) {
                  const exp = decodeJwtExp(t);
                  if (exp) {
                    tokenCache = { token: t, expiresAt: exp * 1000, sessionId: currentSessionId };
                  } else {
                    // No exp claim — cache for 50s as a safe fallback
                    tokenCache = { token: t, expiresAt: Date.now() + 50000, sessionId: currentSessionId };
                  }
                }
                // If getToken() returns null (Clerk not ready), do NOT cache
                return t;
              } finally {
                pendingTokenPromise = null;
              }
            })();
          }
          token = await pendingTokenPromise;
        }
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch (err) {
      console.warn("Failed to attach Clerk token:", err);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// معالجة الاستجابات غير المتوقعة
apiRequest.interceptors.response.use(
  (response) => response,
  (error) => {
    // Clear cached token on 401 so the next request fetches a fresh one
    if (error?.response?.status === 401) {
      tokenCache = { token: null, expiresAt: 0, sessionId: null };
      pendingTokenPromise = null;
    }
    if (
      error.response?.data &&
      typeof error.response.data === "string" &&
      error.response.data.startsWith("<!DOCTYPE")
    ) {
      return Promise.reject(new Error("فشل الاتصال – تأكد من تسجيل الدخول"));
    }
    return Promise.reject(error);
  }
);

export default apiRequest;
