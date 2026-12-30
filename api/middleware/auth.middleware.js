import prisma from "../lib/prisma.js";

// دالة مساعدة لجلب بيانات المستخدم من Clerk API
async function fetchClerkUser(userId) {
  const clerkApiUrl = `https://api.clerk.com/v1/users/${userId}`;
  const response = await fetch(clerkApiUrl, {
    headers: {
      Authorization: `Bearer ${process.env.CLERK_SECRET_KEY}`,
    },
  });
  if (!response.ok) {
    throw new Error(`فشل جلب بيانات المستخدم من Clerk: ${response.status}`);
  }
  return response.json();
}

// مزامنة خفيفة لبيانات المستخدم من Clerk عند وجود سجل ناقص محلياً
// (مثال:localhost حيث الـ webhook غير متاح) — بدون استدعاءات Clerk في كل طلب
async function syncUserProfileIfNeeded(clerkUserId, existingUser, req) {
  const explicitSync = req?.query?.syncProfile === "true";
  const needsSync =
    explicitSync ||
    !existingUser.username ||
    !existingUser.avatar ||
    existingUser.username.startsWith("user_");

  if (!needsSync) return existingUser;

  try {
    const clerkUser = await fetchClerkUser(clerkUserId);
    const primaryEmail =
      clerkUser.email_addresses?.find(
        (e) => e.id === clerkUser.primary_email_address_id
      )?.email_address || "";

    const updated = await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        clerkId: clerkUserId.startsWith("user_") ? clerkUserId : `user_${clerkUserId}`,
        email: primaryEmail || existingUser.email,
        username:
          [clerkUser.first_name, clerkUser.last_name].filter(Boolean).join(" ") ||
          clerkUser.username ||
          existingUser.username,
        avatar: clerkUser.profile_image_url || existingUser.avatar,
      },
    });
    return updated;
  } catch (err) {
    console.warn("⚠️ فشل مزامنة الملف الشخصي محلياً:", err.message);
    return existingUser;
  }
}

export const requireAuth = async (req, res, next) => {
  try {
    // استخراج userId من req.auth() (Clerk middleware)
    const { userId: clerkUserId } = req.auth();

    if (!clerkUserId) {
      return res.status(401).json({ success: false, message: "غير مصرح — يجب تسجيل الدخول" });
    }

    // البحث عن المستخدم في قاعدة البيانات مع معالجة اختلاف تنسيق clerkId
    const normalizedClerkId = clerkUserId.trim();
    const ensuredClerkId = normalizedClerkId.startsWith("user_")
      ? normalizedClerkId
      : `user_${normalizedClerkId}`;
    const clerkIdCandidates = [...new Set([ensuredClerkId, normalizedClerkId])];

    let user = null;
    for (const candidate of clerkIdCandidates) {
      user = await prisma.user.findUnique({ where: { clerkId: candidate } });
      if (user) break;
    }

    // إذا لم يُعثر على المستخدم عبر clerkId، حاول البحث عبر البريد الإلكتروني من Clerk
    if (!user) {
      let clerkUser;
      try {
        clerkUser = await fetchClerkUser(normalizedClerkId);
      } catch (clerkErr) {
        console.warn("⚠️ Clerk API غير متاح، سيتم المتابعة دون بحث عبر البريد:", clerkErr.message);
        clerkUser = null;
      }

      if (clerkUser?.email_addresses?.length) {
        const primaryEmail = clerkUser.email_addresses.find(
          (e) => e.id === clerkUser.primary_email_address_id
        )?.email_address;

        if (primaryEmail) {
          user = await prisma.user.findUnique({ where: { email: primaryEmail } });
        }
      }
    }

    // إذا لم يُعثر على المستخدم نهائياً، قم بإنشائه تلقائياً باستخدام بيانات Clerk
    if (!user) {
      console.log(`🆕 إنشاء مستخدم جديد تلقائياً: clerkId = ${clerkUserId}`);

      let clerkUser;
      try {
        clerkUser = await fetchClerkUser(normalizedClerkId);
      } catch (clerkErr) {
        console.warn("⚠️ Clerk API غير متاح، سيتم إنشاء المستخدم ببيانات أساسية:", clerkErr.message);
        clerkUser = null;
      }

      // استخراج البريد الإلكتروني الأساسي (نستخدم null بدلاً من "" لتجنب انتهاك @unique)
      const primaryEmail = clerkUser?.email_addresses?.find(
        (e) => e.id === clerkUser.primary_email_address_id
      )?.email_address || null;

      // اسم مستخدم افتراضي يحتوي على جزء من clerkUserId مع مSuffix عشوائي لضمان التفرد تحت @unique
      const randomSuffix = Math.random().toString(36).slice(2, 8);
      const fallbackUsername = `user_${normalizedClerkId.slice(-8)}`;
      const baseUsername = clerkUser?.username || clerkUser?.first_name || fallbackUsername;
      const username = `${baseUsername}_${randomSuffix}`;

      try {
        user = await prisma.user.create({
          data: {
            clerkId: normalizedClerkId,
            email: primaryEmail,
            username,
            avatar: clerkUser?.profile_image_url || "",
            role: "USER",
          },
        });
      } catch (createErr) {
        // إذا فشل الإنشاء بسبب انتهاك unique، حاول البحث مرة أخرى عبر clerkId والبريد
        user = await prisma.user.findUnique({ where: { clerkId: normalizedClerkId } });
        if (!user && primaryEmail) {
          user = await prisma.user.findUnique({ where: { email: primaryEmail } });
        }
        if (!user) throw createErr;
      }
    }

    // توافق clerkId في قاعدة البيانات مع القيمة الواردة من Clerk للمستقبل
    if (user && user.clerkId !== normalizedClerkId) {
      await prisma.user.update({
        where: { id: user.id },
        data: { clerkId: normalizedClerkId },
      }).catch(console.error);
    }

    // مزامنة خفيفة لبيانات المستخدم من Clerk إذا كان السجل المحلي ناقصاً
    // (مثال: localhost حيث الـ webhook غير متاح) — بدون استدعاءات Clerk في كل طلب
    if (user) {
      user = await syncUserProfileIfNeeded(clerkUserId, user, req);
    }

    // التحقق من الحظر
    if (user.banned) {
      return res.status(403).json({ success: false, message: "حسابك محظور" });
    }

    // تحديث آخر تسجيل دخول (في الخلفية)
    prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    }).catch(console.error);

    req.user = user; // الآن req.user.id يحمل MongoDB id
    next();
  } catch (error) {
    console.error("❌ خطأ في requireAuth:", error);
    return res.status(500).json({ success: false, message: "خطأ في الخادم" });
  }
};

// ── requireAdmin ─────────────────────────────────────────────
export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({ success: false, message: "ممنوع — للأدمن فقط" });
  }
  next();
};
