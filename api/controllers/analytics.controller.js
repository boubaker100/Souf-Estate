// ============================================================
// controllers/analytics.controller.js
// ============================================================
import prisma from "../lib/prisma.js";

const ALLOWED_EVENTS = new Set([
  "install_click",
  "install_accepted",
  "app_installed",
]);

// ─────────────────────────────────────────────────────────────
// POST /api/analytics/install
// يسجّل حدث تثبيت (نقر / قبول / تثبيت فعلي)
// ─────────────────────────────────────────────────────────────
export const trackInstallEvent = async (req, res, next) => {
  try {
    const { event } = req.body ?? {};

    if (typeof event !== "string" || !ALLOWED_EVENTS.has(event)) {
      return res.status(400).json({
        success: false,
        message: "event غير صالح",
      });
    }

    const record = await prisma.installEvent.create({
      data: {
        event,
        device: req.get("user-agent") || null,
      },
    });

    res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
};