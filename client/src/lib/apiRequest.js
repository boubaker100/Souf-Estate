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

// Clerk JWT getter, registered by <AuthTokenBridge /> inside ClerkProvider.
// @clerk/clerk-react does not expose window.Clerk, so the token cannot be read
// from a global; we inject the getter from the React tree instead.
let tokenGetter = null;

export function setTokenGetter(fn) {
  tokenGetter = fn;
}

// ✅ إضافة Clerk Bearer Token لكل طلب
apiRequest.interceptors.request.use(
  async (config) => {
    try {
      let token = null;
      if (tokenGetter) {
        token = await tokenGetter();
      } else if (typeof window !== "undefined" && window.Clerk?.session) {
        token = await window.Clerk.session.getToken();
      }
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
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
