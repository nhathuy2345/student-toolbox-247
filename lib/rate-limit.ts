import { Redis } from "@upstash/redis";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const ANON_BURST_LIMIT_PER_MIN = 3;
const AUTH_BURST_LIMIT_PER_MIN = 15;
const BOT_UA_PATTERN = /^(curl|wget|python-requests|python-urllib|httpie|scrapy|go-http-client|java\/|libwww-perl)/i;

function getClientIp(hdrs: Headers): string {
  const rawIp =
    hdrs.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("cf-connecting-ip")?.trim() ||
    hdrs.get("x-real-ip")?.trim() ||
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "anonymous";

  return rawIp.replace(/^::ffff:/i, "");
}

async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret,
        response: token,
        remoteip: ip,
      }),
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export type QuotaTool = "aiTools" | "plagiarism";

export type RateLimitSuccess = {
  success: true;
  remaining: number;
  limit: number;
  used: number;
};

export type RateLimitFailure = {
  success: false;
  error: string;
  code: "bot" | "captcha" | "burst" | "quota";
  limit: number | null;
  used: number | null;
  remaining: number;
  upgradeUrl: "/nang-cap";
};

export type RateLimitResult = RateLimitSuccess | RateLimitFailure;

function denied(
  code: RateLimitFailure["code"],
  error: string,
  limit: number | null = null,
  used: number | null = null
): RateLimitFailure {
  return {
    success: false,
    error,
    code,
    limit,
    used,
    remaining: 0,
    upgradeUrl: "/nang-cap",
  };
}

export function rateLimitResponse(result: RateLimitResult) {
  if (result.success) return null;
  return NextResponse.json(
    {
      error: result.error,
      code: result.code,
      limit: result.limit,
      used: result.used,
      remaining: result.remaining,
      upgradeUrl: result.upgradeUrl,
    },
    { status: 429 }
  );
}

export async function readDailyQuota(userId: string, toolType: QuotaTool, limit: number) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const raw = await redis.get<number | string>(`limit:${userId}:${toolType}:${today}`);
  const consumed = Number(raw || 0);
  const unlimited = limit >= 99999;
  return {
    tool: toolType,
    limit,
    used: Math.min(consumed, limit),
    remaining: unlimited ? limit : Math.max(0, limit - consumed),
    unlimited,
  };
}

export async function checkRateLimit(
  toolType: QuotaTool,
  limit: number,
  captchaToken?: string
): Promise<RateLimitResult> {
  const { userId } = await auth();
  const hdrs = await headers();
  const clientIp = getClientIp(hdrs);
  const identifier = userId || `ip:${clientIp}`;

  // 1. Anti-bot & optional CAPTCHA checks for unauthenticated free-tier users
  if (!userId) {
    const userAgent = hdrs.get("user-agent")?.trim() || "";
    if (!userAgent || BOT_UA_PATTERN.test(userAgent)) {
      return denied(
        "bot",
        "Yêu cầu bị từ chối do phát hiện truy cập tự động. Vui lòng sử dụng trình duyệt hoặc đăng nhập."
      );
    }

    if (process.env.TURNSTILE_SECRET_KEY) {
      const token = captchaToken || hdrs.get("x-turnstile-token") || "";
      const captchaOk = await verifyTurnstile(token, clientIp);
      if (!captchaOk) {
        return denied("captcha", "Vui lòng hoàn thành xác minh CAPTCHA hoặc đăng nhập để tiếp tục.");
      }
    }
  }

  // 2. Burst / velocity rate limit (fixed 60-second window) to block rapid-fire spam
  const burstLimit = userId ? AUTH_BURST_LIMIT_PER_MIN : ANON_BURST_LIMIT_PER_MIN;
  const minuteBucket = Math.floor(Date.now() / 60000);
  const burstKey = `burst:${identifier}:${minuteBucket}`;
  const burstCount = await redis.incr(burstKey);
  if (burstCount === 1) {
    await redis.expire(burstKey, 60);
  }
  if (burstCount > burstLimit) {
    return denied(
      "burst",
      `Bạn thao tác quá nhanh (tối đa ${burstLimit} yêu cầu/phút). Chờ khoảng 1 phút. Nâng cấp nếu bạn cần nhiều lượt hơn mỗi ngày.`,
      burstLimit,
      burstCount
    );
  }

  // 3. Atomic daily quota check (UTC+7 Vietnam time)
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const dailyKey = `limit:${identifier}:${toolType}:${today}`;

  const newUsage = await redis.incr(dailyKey);
  if (newUsage === 1) {
    await redis.expire(dailyKey, 86400);
  }

  if (newUsage > limit) {
    return denied(
      "quota",
      `Bạn còn 0/${limit} lượt hôm nay. Nâng cấp để dùng không giới hạn.`,
      limit,
      limit
    );
  }

  return { success: true, remaining: Math.max(0, limit - newUsage), limit, used: newUsage };
}
