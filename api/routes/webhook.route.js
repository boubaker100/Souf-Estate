import { Webhook } from "svix";
import prisma from "../lib/prisma.js";
import { clerkClient } from "@clerk/clerk-sdk-node";
import express from "express";

const router = express.Router();

// ============================================================
// Clerk Webhook — مزامنة تحديثات المستخدم (user.updated / user.created)
// ============================================================

const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

router.post("/", async (req, res) => {
  if (!WEBHOOK_SECRET) {
    console.warn("⚠️ CLERK_WEBHOOK_SECRET غير مضبوط — يتم تجاهل التحقق من الـ webhook");
    return res.status(200).json({ received: true });
  }

  const wh = new Webhook(WEBHOOK_SECRET);
  const svixId = req.headers["svix-id"];
  const svixTimestamp = req.headers["svix-timestamp"];
  const svixSignature = req.headers["svix-signature"];

  if (!svixId || !svixTimestamp || !svixSignature) {
    return res.status(400).json({ success: false, message: "عناوين svix مفقودة" });
  }

  let evt;
  try {
    evt = wh.verify(req.body.toString(), {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
  } catch (err) {
    console.error("❌ فشل التحقق من توقيع الـ webhook:", err.message);
    return res.status(400).json({ success: false, message: "توقيع غير صالح" });
  }

  const { type, data } = evt;

  // مزامنة تحديث ملف المستخدم من Clerk إلى قاعدة البيانات المحلية
  if (type === "user.updated" || type === "user.created") {
    try {
      await syncClerkUser(data);
    } catch (err) {
      console.error(`❌ فشل مزامنة المستخدم (${type}):`, err.message);
      return res.status(500).json({ success: false, message: "فشل المزامنة" });
    }
  }

  return res.status(200).json({ received: true, type });
});

async function syncClerkUser(clerkUser) {
  const clerkUserId = clerkUser.id;
  const normalizedClerkId = clerkUserId.startsWith("user_")
    ? clerkUserId
    : `user_${clerkUserId}`;

  const primaryEmail =
    clerkUser.email_addresses?.find(
      (e) => e.id === clerkUser.primary_email_address_id
    )?.email_address || "";

  const username =
    [clerkUser.first_name, clerkUser.last_name].filter(Boolean).join(" ") ||
    clerkUser.username ||
    `user_${Date.now()}`;
  const avatar = clerkUser.profile_image_url || "";

  let user = await prisma.user.findUnique({
    where: { clerkId: normalizedClerkId },
  });

  if (!user && primaryEmail) {
    user = await prisma.user.findUnique({ where: { email: primaryEmail } });
  }

  if (user) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        clerkId: normalizedClerkId,
        email: primaryEmail || user.email,
        username,
        avatar,
      },
    });
  } else {
    await prisma.user.create({
      data: {
        clerkId: normalizedClerkId,
        email: primaryEmail || "",
        username,
        avatar,
        role: "USER",
      },
    });
  }
}

export const requireAuth = async (req, res, next) => {
  try {
    const { userId: clerkUserId } = req.auth();

    if (!clerkUserId) {
      return res.status(401).json({ success: false, message: "غير مصرح — يجب تسجيل الدخول" });
    }

    let user = await prisma.user.findUnique({
      where: { clerkId: clerkUserId },
    });

    // ⭐ إنشاء المستخدم تلقائياً إذا لم يكن موجوداً
    if (!user) {
      const clerkUser = await clerkClient.users.getUser(clerkUserId);
      const primaryEmail = clerkUser.emailAddresses.find(
        (e) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress;

      user = await prisma.user.create({
        data: {
          clerkId: clerkUserId,
          email: primaryEmail || "",
          username: clerkUser.username || clerkUser.firstName || `user_${Date.now()}`,
          avatar: clerkUser.profileImageUrl || "",
          role: "USER",
        },
      });
    }

    if (user.banned) {
      return res.status(403).json({ success: false, message: "حسابك محظور" });
    }

    // تحديث آخر تسجيل دخول
    prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    }).catch(console.error);

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({ success: false, message: "ممنوع — للأدمن فقط" });
  }
  next();
};

export default router;