import { Redis } from "@upstash/redis";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export async function checkRateLimit(toolType: "aiTools" | "plagiarism", limit: number) {
  const { userId } = await auth();

  let identifier = userId;
  if (!identifier) {
    const hdrs = await headers();
    const forwardedFor = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim();
    const realIp = hdrs.get("x-real-ip")?.trim();
    identifier = `ip:${forwardedFor || realIp || "anonymous"}`;
  }

  // Lấy ngày hiện tại theo giờ VN (YYYY-MM-DD)
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

  // Key lưu trữ: limit:{identifier}:{tool}:{date}
  const key = `limit:${identifier}:${toolType}:${today}`;

  // Lấy số lượt đã dùng
  const currentUsage = (await redis.get<number>(key)) || 0;

  if (currentUsage >= limit) {
    return {
      success: false,
      error: `Bạn đã hết lượt dùng hôm nay (${limit}/${limit}). Vui lòng nâng cấp gói hoặc quay lại vào ngày mai.`,
    };
  }

  // Tăng lượt dùng lên 1 và set thời gian hết hạn là 24 giờ (để tự động reset)
  await redis.incr(key);
  if (currentUsage === 0) {
    await redis.expire(key, 86400);
  }

  return { success: true, remaining: limit - currentUsage - 1 };
}
