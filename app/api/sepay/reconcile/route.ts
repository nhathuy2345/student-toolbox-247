import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { captureApiError } from "@/lib/monitoring";
import { getSepayRuntimeConfig, reconcileSepayOrders, redis, SepayWebhookPayload } from "@/lib/sepay";
import { getAllOrders } from "@/lib/db";

async function isAuthorized(req: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization") || "";
  if (cronSecret && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const bufA = Buffer.from(token, "utf8");
    const bufB = Buffer.from(cronSecret, "utf8");
    if (bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB)) {
      return true;
    }
  }

  const cookieStore = await cookies();
  const adminToken = cookieStore.get("st_admin_session")?.value;
  return adminToken === "authenticated";
}

export async function GET(req: Request) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  if (searchParams.get("logs") === "1") {
    const [webhookLogs, reconcileLogs, orders] = await Promise.all([
      redis.lrange<string>("sepay:webhook:logs", 0, 49),
      redis.lrange<string>("sepay:reconcile:logs", 0, 19),
      getAllOrders(100),
    ]);
    return NextResponse.json({
      orders,
      webhookLogs: webhookLogs.map((l) => (typeof l === "string" ? JSON.parse(l) : l)),
      reconcileLogs: reconcileLogs.map((l) => (typeof l === "string" ? JSON.parse(l) : l)),
      config: getSepayRuntimeConfig(),
    });
  }

  try {
    const report = await reconcileSepayOrders();
    return NextResponse.json(report);
  } catch (err: unknown) {
    captureApiError(err, { route: "/api/sepay/reconcile" });
    const message = err instanceof Error ? err.message : "Reconciliation error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      transactions?: SepayWebhookPayload[];
    };
    const report = await reconcileSepayOrders(
      Array.isArray(body.transactions) ? body.transactions : undefined
    );
    return NextResponse.json(report);
  } catch (err: unknown) {
    captureApiError(err, { route: "/api/sepay/reconcile" });
    const message = err instanceof Error ? err.message : "Reconciliation error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
