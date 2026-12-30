import dotenv from "dotenv";
import { clerkClient } from "@clerk/clerk-sdk-node";
import prisma from "../lib/prisma.js";

dotenv.config();

const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;

if (!CLERK_SECRET_KEY) {
  console.error("❌ CLERK_SECRET_KEY is not set in environment");
  process.exit(1);
}

// @clerk/clerk-sdk-node v4 auto-initializes from process.env.CLERK_SECRET_KEY
// No setKey() call is needed (see webhook.route.js usage).

/**
 * Compute a display name from a Clerk user record.
 * Priority: [firstName, lastName] → username → email prefix
 */
function computeDisplayName(clerkUser) {
  const fullName = [
    clerkUser.first_name || clerkUser.firstName,
    clerkUser.last_name || clerkUser.lastName,
  ]
    .filter(Boolean)
    .join(" ");
  if (fullName) return fullName;
  if (clerkUser.username) return clerkUser.username;
  const email = clerkUser.email_addresses?.[0]?.email_address || "";
  return email.split("@")[0] || `user_${clerkUser.id}`;
}

async function main() {
  let totalClerkUsers = 0;
  let updated = 0;
  let created = 0;
  let skipped = 0;
  let errors = 0;

  console.log("🔄 Starting Clerk → MongoDB user sync...");

  try {
    // Fetch all Clerk users with pagination
    let hasMore = true;
    let offset = 0;
    const limit = 100;

    while (hasMore) {
      let response;
      try {
        response = await clerkClient.users.getUserList({ limit, offset });
      } catch (err) {
        errors++;
        console.error(
          `   ❌ Clerk API error at offset ${offset}: ${err.message}`,
          err.response ? JSON.stringify(err.response?.data ?? {}, null, 2) : ""
        );
        break;
      }

      // Normalize: @clerk/clerk-sdk-node may return an array or { data, totalCount }
      const users = Array.isArray(response)
        ? response
        : response?.data ?? [];

      totalClerkUsers += users.length;

      if (users.length === 0) {
        break;
      }

      for (const clerkUser of users) {
        try {
          const primaryEmail =
            clerkUser.email_addresses?.find(
              (e) => e.id === clerkUser.primary_email_address_id
            )?.email_address || "";

          const normalizedClerkId = clerkUser.id.startsWith("user_")
            ? clerkUser.id
            : `user_${clerkUser.id}`;
          const displayName = computeDisplayName(clerkUser);
          const avatar = clerkUser.profile_image_url || "";

          // Match by email first (most reliable across Dev/Prod environments),
          // then fall back to clerkId
          let user = null;
          if (primaryEmail) {
            user = await prisma.user.findUnique({
              where: { email: primaryEmail },
            });
          }

          if (!user) {
            user = await prisma.user.findUnique({
              where: { clerkId: normalizedClerkId },
            });
          }

          if (user) {
            // Check if anything actually changed before updating
            const needsUpdate =
              user.username !== displayName ||
              user.avatar !== avatar ||
              user.clerkId !== normalizedClerkId;

            if (needsUpdate) {
              await prisma.user.update({
                where: { id: user.id },
                data: {
                  clerkId: normalizedClerkId,
                  email: primaryEmail || user.email,
                  username: displayName,
                  avatar,
                },
              });
              updated++;
              console.log(
                `   ✅ Updated user ${user.id}: "${displayName}" (email: ${primaryEmail || "none"})`
              );
            } else {
              skipped++;
            }
          } else {
            await prisma.user.create({
              data: {
                clerkId: normalizedClerkId,
                email: primaryEmail || "",
                username: displayName,
                avatar,
                role: "USER",
              },
            });
            created++;
            console.log(
              `   ➕ Created user: "${displayName}" (email: ${primaryEmail || "none"})`
            );
          }
        } catch (err) {
          errors++;
          console.error(
            `   ❌ Error syncing Clerk user ${clerkUser.id}: ${err.message}`
          );
        }
      }

      hasMore = users.length === limit;
      offset += limit;
    }

    console.log("\n📊 Sync complete:");
    console.log(`   Total Clerk users fetched: ${totalClerkUsers}`);
    console.log(`   Updated: ${updated}`);
    console.log(`   Created: ${created}`);
    console.log(`   Skipped (no change): ${skipped}`);
    console.log(`   Errors: ${errors}`);
  } catch (err) {
    console.error("❌ Fatal sync error:", err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();

