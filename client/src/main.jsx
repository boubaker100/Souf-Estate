import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import "leaflet/dist/leaflet.css";
import { ClerkProvider } from "@clerk/clerk-react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useRegisterSW } from "virtual:pwa-register/react";
import apiRequest from "./lib/apiRequest.js";

const queryClient = new QueryClient();
// Import your Publishable Key
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
  throw new Error("Add your Clerk Publishable Key to the .env file");
}

// Wake up the Render backend (free tier spins down after 15 min of inactivity).
// Fire-and-forget on app load so the first real request doesn't hang on cold start.
function RenderWarmer() {
  useEffect(() => {
    apiRequest.get("/api/health").catch(() => {});
  }, []);
  return null;
}

function SWRegister() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onNeedRefresh() {},
    onRegisteredSW(swUrl) {
      console.log("SW registered:", swUrl);
    },
    onRegisterError(error) {
      console.error("SW registration error:", error);
    },
  });

  if (!needRefresh) return null;

  return (
    <div style={{ position: "fixed", bottom: 16, left: 16, zIndex: 9999, background: "#111", color: "#fff", padding: "10px 14px", borderRadius: 8 }}>
      <span>تحديث جديد متاح</span>
      <button onClick={() => updateServiceWorker(true)} style={{ marginLeft: 10 }}>
        تحديث
      </button>
      <button onClick={() => setNeedRefresh(false)} style={{ marginLeft: 10 }}>
        إغلاق
      </button>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RenderWarmer />
    <QueryClientProvider client={queryClient}>
      <ClerkProvider
        domain=".souf-estate.online"
        allowedRedirectOrigins={[
          "https://www.souf-estate.online",
          "https://souf-estate.online",
        ]}
        publishableKey={PUBLISHABLE_KEY}
        appearance={{ elements: { footerAction: { display: "none" } } }}
      >
        <SWRegister />
        <App />
      </ClerkProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
