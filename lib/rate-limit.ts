import { Redis } from "@upstash/redis";
import { auth } from "@clerk/nextjs/server";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export async function checkRateLimit(toolType: "aiTools" | "plagiarism", limit: number) {
  const { userId, sessionClaims } = await auth();
  
  if (!userId) {
    return { success: false, error: "Vui lòng đăng nhập để sử dụng tính năng này." };
  }

  // Lấy ngày hiện tại theo giờ VN (YYYY-MM-DD)
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  
  // Key lưu trữ: limit:{userId}:{tool}:{date}
  const key = `limit:${userId}:${toolType}:${today}`;

  // Lấy số lượt đã dùng
  const currentUsage = (await redis.get<number>(key)) || 0;

  if (currentUsage >= limit) {
    return { 
      success: false, 
      error: `Bạn đã hết lượt dùng hôm nay (${limit}/${limit}). Vui lòng nâng cấp gói hoặc quay lại vào ngày mai.` 
    };
  }

  // Tăng lượt dùng lên 1 và set thời gian hết hạn là 24 giờ (để tự động reset)
  await redis.incr(key);
  if (currentUsage === 0) {
    await redis.expire(key, 86400); 
  }

  return { success: true, remaining: limit - currentUsage - 1 };
}