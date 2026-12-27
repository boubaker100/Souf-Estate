import React, { useEffect, useLayoutEffect } from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import "leaflet/dist/leaflet.css";
import { ClerkProvider, useAuth } from "@clerk/clerk-react";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useRegisterSW } from "virtual:pwa-register/react";
import apiRequest, { setTokenGetter } from "./lib/apiRequest.js";

const queryClient = new QueryClient();
// Import your Publishable Key
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
  throw new Error("Add your Clerk Publishable Key to the .env file");
}

// Wake up the Render backend (free tier spins down after 15 min of inactivity).
// Fire-and-forget on app load so the first real request doesn't hang on cold start.
// Production-only; runs once per session (StrictMode-safe); deferred after mount.
let hasWarmed = false;

function RenderWarmer() {
  useEffect(() => {
    if (!import.meta.env.PROD || hasWarmed) return;
    hasWarmed = true;
    const timer = setTimeout(() => {
      apiRequest.get("/api/health").catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, []);
  return null;
}

// Registers the Clerk token getter with the apiRequest interceptor so every
// request carries a valid Bearer JWT. @clerk/clerk-react does not expose
// window.Clerk, so the token must come from this React hook.
function AuthTokenBridge() {
  const { getToken } = useAuth();
  useLayoutEffect(() => {
    setTokenGetter(() => getToken());
    return () => setTokenGetter(null);
  }, [getToken]);
  return null;
}

function SWRegister() {
  useRegisterSW({

    onRegisterError(error) {
      console.error("SW registration error:", error);
    },
  });

  return null;
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RenderWarmer />
    <QueryClientProvider client={queryClient}>
      <ClerkProvider
    publishableKey={PUBLISHABLE_KEY}
  allowedRedirectOrigins={["https://souf-estate.online"]}
  signInUrl="/sign-in"
  signUpUrl="/sign-in"
  signInFallbackRedirectUrl="/"
  signUpFallbackRedirectUrl="/"
  afterSignOutUrl="/"
      
        appearance={{ elements: { footerAction: { display: "none" } } }}
      >
        <AuthTokenBridge />
        <SWRegister />
        <App />
      </ClerkProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);