// ============================================================
// controllers/analytics.controller.js
// ============================================================
import prisma from "../lib/prisma.js";

const ALLOWED_EVENTS = new Set([
  "install_click",
  "install_accepted",
  "app_installed",
]);

const ALLOWED_SOURCE_CONTEXTS = new Set(["webview", "browser", "unknown"]);
const ALLOWED_IN_APP_PROVIDERS = new Set([
  "facebook",
  "instagram",
  "tiktok",
  "none",
  "unknown",
]);
const ALLOWED_PLATFORMS = new Set(["android", "ios", "desktop", "unknown"]);

const normalizeMetadata = (value, allowedValues) => {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  return allowedValues.has(normalized) ? normalized : null;
};

// ─────────────────────────────────────────────────────────────
// POST /api/analytics/install
// يسجّل حدث تثبيت (نقر / قبول / تثبيت فعلي)
// ─────────────────────────────────────────────────────────────
export const trackInstallEvent = async (req, res, next) => {
  try {
    const { event, source_context, in_app_provider, platform } = req.body ?? {};

    if (typeof event !== "string" || !ALLOWED_EVENTS.has(event)) {
      return res.status(400).json({
        success: false,
        message: "event غير صالح",
      });
    }

    // الميتاداتا اختيارية ومتوافقة عكسيًا: الطلبات القديمة التي ترسل event
    // فقط تظل تعمل وتُحفظ بألغاز فارغة.
    const record = await prisma.installEvent.create({
      data: {
        event,
        device: req.get("user-agent") || null,
        sourceContext: normalizeMetadata(source_context, ALLOWED_SOURCE_CONTEXTS),
        inAppProvider: normalizeMetadata(in_app_provider, ALLOWED_IN_APP_PROVIDERS),
        platform: normalizeMetadata(platform, ALLOWED_PLATFORMS),
      },
    });

    res.status(201).json({
      success: true,
      data: {
        id: record.id,
        event: record.event,
        device: record.device,
        sourceContext: record.sourceContext,
        inAppProvider: record.inAppProvider,
        platform: record.platform,
        createdAt: record.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};