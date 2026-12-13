import crypto from "crypto";
import { clerkClient } from "@clerk/nextjs/server";
import { Redis } from "@upstash/redis";
import { upsertColdOrder } from "@/lib/db";
import { sendOrderExpiredEmail, sendPaymentReceiptEmail } from "@/lib/email";

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export type SepayPlanId = "pro" | "premium" | "lifetime";

export const PLAN_PRICES: Record<SepayPlanId, number> = {
  pro: 30000,
  premium: 99000,
  lifetime: 199000,
};

export type OrderStatus = "pending" | "paid" | "failed" | "expired" | "refunded";

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "failed", "expired"],
  paid: ["refunded"],
  failed: ["paid", "expired"],
  expired: ["paid"],
  refunded: [],
};

export interface OrderHistoryEntry {
  from: OrderStatus | null;
  to: OrderStatus;
  at: string;
  reason: string;
  transactionId?: string;
}

export interface OrderData {
  orderCode: string;
  userId: string;
  planId: SepayPlanId;
  amount: number;
  status: OrderStatus;
  createdAt: string;
  expiresAt: string;
  paidAt?: string;
  failedAt?: string;
  refundedAt?: string;
  transactionId?: string;
  history: OrderHistoryEntry[];
}

export interface SepayWebhookPayload {
  id?: string | number;
  gateway?: string;
  transactionDate?: string;
  accountNumber?: string;
  code?: string | null;
  content?: string;
  description?: string;
  transferType?: "in" | "out" | string;
  transferAmount?: number | string;
  accumulated?: number | string;
  subAccount?: string | null;
  referenceCode?: string;
  [key: string]: unknown;
}

export interface WebhookLogEntry {
  logId: string;
  receivedAt: string;
  authValid: boolean;
  outcome: string;
  transactionId?: string;
  orderCode?: string;
  transferAmount?: number;
  transferType?: string;
  gateway?: string;
  transactionDate?: string;
  rawPayload: Record<string, unknown>;
}

const ORDER_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const TX_TTL_SECONDS = 60 * 60 * 24 * 90; // 90 days for idempotency & audit
const WEBHOOK_LOG_MAX = 500;
const REPLAY_PAST_WINDOW_MS = 24 * 60 * 60 * 1000; // 24h for delayed bank webhooks
const REPLAY_FUTURE_WINDOW_MS = 5 * 60 * 1000; // 5m clock skew tolerance

export function orderKey(orderCode: string) {
  return `sepay:order:${orderCode.toUpperCase()}`;
}

export function txKey(transactionId: string) {
  return `sepay:tx:${transactionId}`;
}

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function transitionOrder(
  order: OrderData,
  to: OrderStatus,
  reason: string,
  transactionId?: string
): OrderData {
  if (!canTransitionOrder(order.status, to)) {
    throw new Error(`Invalid order state transition: ${order.status} -> ${to}`);
  }

  const now = new Date().toISOString();
  const next: OrderData = {
    ...order,
    status: to,
    ...(to === "paid" ? { paidAt: now } : {}),
    ...(to === "failed" ? { failedAt: now } : {}),
    ...(to === "refunded" ? { refundedAt: now } : {}),
    ...(transactionId ? { transactionId } : {}),
    history: [
      ...(order.history || []),
      {
        from: order.status,
        to,
        at: now,
        reason,
        ...(transactionId ? { transactionId } : {}),
      },
    ],
  };

  return next;
}

export async function getOrder(orderCode: string): Promise<OrderData | null> {
  const raw = await redis.get<string | OrderData>(orderKey(orderCode));
  if (!raw) return null;
  const parsed = typeof raw === "string" ? (JSON.parse(raw) as OrderData) : raw;
  return {
    ...parsed,
    orderCode: parsed.orderCode || orderCode.toUpperCase(),
    history: parsed.history || [],
  };
}

export async function saveOrder(order: OrderData, ttlSeconds = ORDER_TTL_SECONDS): Promise<void> {
  await Promise.all([
    redis.set(orderKey(order.orderCode), JSON.stringify(order), { ex: ttlSeconds }),
    upsertColdOrder(order),
  ]);
  try {
    await redis.sadd(`sepay:user-orders:${order.userId}`, order.orderCode);
  } catch (err) {
    console.error("[SePay] user order index failed:", err);
  }
}

export async function listRedisOrders(): Promise<OrderData[]> {
  const orderKeys: string[] = [];
  let cursor = "0";
  do {
    const [nextCursor, keys] = await redis.scan(cursor, {
      match: "sepay:order:*",
      count: 100,
    });
    cursor = String(nextCursor);
    orderKeys.push(...keys);
  } while (cursor !== "0");

  const orders: OrderData[] = [];
  for (const key of orderKeys) {
    const raw = await redis.get<string | OrderData>(key);
    if (!raw) continue;
    const order = typeof raw === "string" ? (JSON.parse(raw) as OrderData) : raw;
    orders.push({ ...order, history: order.history || [] });
  }
  return orders;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function firstEnv(...keys: string[]): string {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) return value;
  }
  return "";
}

function getWebhookApiKey(): string {
  return firstEnv("SEPAY_WEBHOOK_API_KEY", "NEXT_PUBLIC_SEPAY_WEBHOOK_API_KEY");
}

function getWebhookHmacSecret(): string {
  return firstEnv("SEPAY_WEBHOOK_HMAC_SECRET", "SEPAY_WEBHOOK_SECRET");
}

export function getSepayRuntimeConfig() {
  return {
    webhookApiKeyConfigured: Boolean(getWebhookApiKey()),
    webhookHmacConfigured: Boolean(getWebhookHmacSecret()),
    transactionsApiConfigured: Boolean(firstEnv("SEPAY_API_TOKEN")),
  };
}

function extractPresentedApiKey(authHeader: string): string {
  const trimmed = authHeader.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/^(?:Apikey|Api-Key|Bearer)\s+(.+)$/i);
  return (match?.[1] || trimmed).trim();
}

function hmacHex(secret: string, message: string): string {
  return crypto.createHmac("sha256", secret).update(message, "utf8").digest("hex").toLowerCase();
}

/**
 * Verifies SePay webhook authenticity using server-only secrets:
 * - Authorization: Apikey <SEPAY_WEBHOOK_API_KEY>
 * - Optional HMAC-SHA256 signature header (x-sepay-signature) via SEPAY_WEBHOOK_HMAC_SECRET
 * Fails closed if no server secret is configured.
 */
export function verifyWebhookAuth(
  req: Request,
  rawBody: string
): { valid: boolean; reason?: string; statusCode?: number } {
  const expectedApiKey = getWebhookApiKey();
  const hmacSecret = getWebhookHmacSecret();

  if (!expectedApiKey && !hmacSecret) {
    return {
      valid: false,
      reason: "Server misconfigured: SEPAY_WEBHOOK_API_KEY or SEPAY_WEBHOOK_HMAC_SECRET must be set",
      statusCode: 500,
    };
  }

  if (expectedApiKey) {
    const presented = extractPresentedApiKey(req.headers.get("authorization") || "");
    if (!presented || !safeEqual(presented, expectedApiKey)) {
      return { valid: false, reason: "Invalid Apikey authorization header", statusCode: 401 };
    }
  }

  if (hmacSecret) {
    const sigHeader =
      req.headers.get("x-sepay-signature") || req.headers.get("x-webhook-signature") || "";
    const normalizedSig = sigHeader.replace(/^sha256=/i, "").trim().toLowerCase();
    const timestamp = req.headers.get("x-sepay-timestamp")?.trim() || "";
    const candidates = [
      ...(timestamp ? [hmacHex(hmacSecret, `${timestamp}.${rawBody}`)] : []),
      hmacHex(hmacSecret, rawBody),
    ];
    const matched = Boolean(normalizedSig) && candidates.some((expected) => safeEqual(normalizedSig, expected));
    if (!matched) {
      return { valid: false, reason: "Invalid HMAC signature", statusCode: 401 };
    }
  }

  return { valid: true };
}

/**
 * Anti-replay timestamp check. Rejects payloads too far in the past or future.
 */
export function verifyWebhookTimestamp(
  req: Request,
  body: SepayWebhookPayload
): { valid: boolean; reason?: string } {
  const headerTs = req.headers.get("x-sepay-timestamp");
  const rawDate = headerTs || body.transactionDate;
  if (!rawDate) return { valid: true };

  // SePay sends "YYYY-MM-DD HH:mm:ss" in VN time (UTC+7) or ISO string / unix seconds
  let parsedMs = Number.NaN;
  if (/^\d{10}$/.test(String(rawDate).trim())) {
    parsedMs = Number(rawDate) * 1000;
  } else if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(String(rawDate).trim())) {
    parsedMs = Date.parse(`${String(rawDate).trim().replace(" ", "T")}+07:00`);
  } else {
    parsedMs = Date.parse(String(rawDate));
  }

  if (Number.isNaN(parsedMs)) {
    return { valid: false, reason: "Invalid transaction timestamp format" };
  }

  const now = Date.now();
  if (parsedMs < now - REPLAY_PAST_WINDOW_MS) {
    return { valid: false, reason: "Webhook timestamp expired (replay window exceeded)" };
  }
  if (parsedMs > now + REPLAY_FUTURE_WINDOW_MS) {
    return { valid: false, reason: "Webhook timestamp is in the future" };
  }

  return { valid: true };
}

export async function logWebhookEvent(entry: Omit<WebhookLogEntry, "logId" | "receivedAt">) {
  const fullEntry: WebhookLogEntry = {
    logId: `wh_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
    receivedAt: new Date().toISOString(),
    ...entry,
  };

  try {
    await redis.lpush("sepay:webhook:logs", JSON.stringify(fullEntry));
    await redis.ltrim("sepay:webhook:logs", 0, WEBHOOK_LOG_MAX - 1);
    await redis.expire("sepay:webhook:logs", TX_TTL_SECONDS);
  } catch (err) {
    console.error("[SePay] Failed to persist webhook log:", err);
  }
}

export function extractTransactionId(body: SepayWebhookPayload): string {
  if (body.id !== undefined && body.id !== null && String(body.id).trim() !== "") {
    return String(body.id).trim();
  }
  if (body.referenceCode && String(body.referenceCode).trim() !== "") {
    return String(body.referenceCode).trim();
  }
  // Deterministic fallback hash if gateway omitted both id and referenceCode
  const fingerprint = `${body.transactionDate || ""}|${body.transferAmount || ""}|${body.content || body.description || ""}`;
  return `hash_${crypto.createHash("sha256").update(fingerprint).digest("hex").slice(0, 24)}`;
}

export function extractOrderCode(content: string): string | null {
  const match = content.match(/STBX[A-Z0-9]+/i);
  return match ? match[0].toUpperCase() : null;
}

export interface ProcessTransactionResult {
  success: boolean;
  duplicate?: boolean;
  outcome:
    | "upgraded"
    | "refunded"
    | "duplicate_tx"
    | "already_paid"
    | "no_order_code"
    | "order_not_found"
    | "insufficient_amount"
    | "invalid_transition"
    | "ignored_outflow";
  orderCode?: string;
  planId?: SepayPlanId;
  transactionId: string;
  message: string;
}

/**
 * Idempotently processes a SePay transaction (from webhook or reconciliation job).
 * Guarantees at-most-once processing via atomic Redis SET NX on `sepay:tx:<txId>`
 * and a per-order mutex `sepay:lock:<orderCode>`.
 */
export async function processSepayTransaction(
  body: SepayWebhookPayload,
  source: "webhook" | "reconcile" = "webhook"
): Promise<ProcessTransactionResult> {
  const transactionId = extractTransactionId(body);
  const content = String(body.content || body.description || "");
  const transferAmount = Number(body.transferAmount || 0);
  const transferType = String(body.transferType || "in").toLowerCase();
  const orderCode = extractOrderCode(content);

  if (!orderCode) {
    return {
      success: true,
      outcome: "no_order_code",
      transactionId,
      message: "No STBX order code found in transfer content",
    };
  }

  // 1. Atomic transaction-level idempotency check
  const claimed = await redis.set(
    txKey(transactionId),
    JSON.stringify({
      transactionId,
      orderCode,
      transferAmount,
      transferType,
      source,
      processedAt: new Date().toISOString(),
    }),
    { nx: true, ex: TX_TTL_SECONDS }
  );

  if (!claimed) {
    return {
      success: true,
      duplicate: true,
      outcome: "duplicate_tx",
      orderCode,
      transactionId,
      message: `Transaction ${transactionId} already processed (idempotent)`,
    };
  }

  // 2. Per-order distributed lock to prevent concurrent double-upgrades
  const lockKey = `sepay:lock:${orderCode}`;
  const lockAcquired = await redis.set(lockKey, transactionId, { nx: true, ex: 30 });
  if (!lockAcquired) {
    // Release tx claim so a retry can process cleanly if needed
    await redis.del(txKey(transactionId));
    throw new Error(`Concurrent processing in progress for order ${orderCode}`);
  }

  try {
    const order = await getOrder(orderCode);
    if (!order) {
      return {
        success: true,
        outcome: "order_not_found",
        orderCode,
        transactionId,
        message: "Order not found or expired",
      };
    }

    // Handle outgoing / refund / reversal transaction
    if (transferType === "out") {
      if (order.status === "paid") {
        const refundedOrder = transitionOrder(
          order,
          "refunded",
          `Outgoing/refund transaction via ${source}`,
          transactionId
        );
        const client = await clerkClient();
        await client.users.updateUserMetadata(order.userId, {
          publicMetadata: {
            plan: "free",
            refundedAt: refundedOrder.refundedAt,
          },
        });
        await saveOrder(refundedOrder);
        return {
          success: true,
          outcome: "refunded",
          orderCode,
          planId: order.planId,
          transactionId,
          message: "Order marked refunded and user plan reverted to free",
        };
      }
      return {
        success: true,
        outcome: "ignored_outflow",
        orderCode,
        transactionId,
        message: "Outgoing transaction ignored for unpaid order",
      };
    }

    // Already paid -> idempotent no-op
    if (order.status === "paid") {
      return {
        success: true,
        duplicate: true,
        outcome: "already_paid",
        orderCode,
        planId: order.planId,
        transactionId,
        message: "Order already paid",
      };
    }

    // Insufficient amount -> transition to failed
    if (transferAmount < order.amount) {
      if (canTransitionOrder(order.status, "failed")) {
        const failedOrder = transitionOrder(
          order,
          "failed",
          `Insufficient amount: received ${transferAmount}, expected ${order.amount} (${source})`,
          transactionId
        );
        await saveOrder(failedOrder);
      }
      return {
        success: false,
        outcome: "insufficient_amount",
        orderCode,
        planId: order.planId,
        transactionId,
        message: `Insufficient amount: received ${transferAmount}, expected ${order.amount}`,
      };
    }

    // Valid payment -> transition pending/failed/expired -> paid
    if (!canTransitionOrder(order.status, "paid")) {
      return {
        success: false,
        outcome: "invalid_transition",
        orderCode,
        planId: order.planId,
        transactionId,
        message: `Cannot transition order from ${order.status} to paid`,
      };
    }

    const now = new Date();
    const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const client = await clerkClient();
    await client.users.updateUserMetadata(order.userId, {
      publicMetadata: {
        plan: order.planId,
        startDate: now.toISOString(),
        endDate: order.planId === "lifetime" ? null : endDate.toISOString(),
        lastOrderCode: orderCode,
        lastTransactionId: transactionId,
      },
    });

    const paidOrder = transitionOrder(
      order,
      "paid",
      `Payment verified via ${source} (${transferAmount} VND)`,
      transactionId
    );
    await saveOrder(paidOrder);

    // Send payment receipt email (awaited so Vercel serverless does not terminate early)
    try {
      const u = await client.users.getUser(order.userId);
      const email = u.emailAddresses[0]?.emailAddress;
      if (email) {
        const name = `${u.firstName || ""} ${u.lastName || ""}`.trim();
        await sendPaymentReceiptEmail({
          to: email,
          userName: name || undefined,
          orderCode,
          planId: order.planId,
          amount: order.amount,
          transactionId,
          paidAt: paidOrder.paidAt || now.toISOString(),
          endDate: order.planId === "lifetime" ? null : endDate.toISOString(),
        });
      }
    } catch (err) {
      console.error("[SePay] Receipt email error:", err);
    }

    return {
      success: true,
      outcome: "upgraded",
      orderCode,
      planId: order.planId,
      transactionId,
      message: `Order ${orderCode} upgraded to ${order.planId}`,
    };
  } catch (err) {
    // Roll back transaction claim if processing threw before completion so reconciliation can retry
    await redis.del(txKey(transactionId));
    throw err;
  } finally {
    await redis.del(lockKey);
  }
}

export interface ReconcileReport {
  runAt: string;
  checkedOrders: number;
  pendingOrders: number;
  expiredMarked: number;
  matchedAndUpgraded: number;
  alreadyProcessed: number;
  fetchedTransactions: number;
  details: Array<{
    orderCode: string;
    action: string;
    transactionId?: string;
    message?: string;
  }>;
  errors: string[];
}

interface SepayApiTransaction {
  id: string | number;
  transaction_date?: string;
  account_number?: string;
  amount_in?: string | number;
  amount_out?: string | number;
  transaction_content?: string;
  reference_number?: string;
}

/**
 * Reconciles internal Redis orders (`sepay:order:*`) against SePay Transactions API
 * (or an optional caller-supplied transaction list) to recover missed webhooks and
 * expire stale pending orders.
 */
export async function reconcileSepayOrders(
  manualTransactions?: SepayWebhookPayload[]
): Promise<ReconcileReport> {
  const report: ReconcileReport = {
    runAt: new Date().toISOString(),
    checkedOrders: 0,
    pendingOrders: 0,
    expiredMarked: 0,
    matchedAndUpgraded: 0,
    alreadyProcessed: 0,
    fetchedTransactions: 0,
    details: [],
    errors: [],
  };

  const orders = await listRedisOrders();
  report.checkedOrders = orders.length;
  report.pendingOrders = orders.filter((order) => order.status === "pending").length;

  // 2. Fetch recent SePay transactions (unless manualTransactions provided)
  let transactions: SepayWebhookPayload[] = manualTransactions || [];
  if (!manualTransactions) {
    const apiToken = process.env.SEPAY_API_TOKEN;
    if (apiToken) {
      try {
        const res = await fetch("https://my.sepay.vn/userapi/transactions/list?limit=100", {
          headers: {
            Authorization: `Bearer ${apiToken}`,
            "Content-Type": "application/json",
          },
          cache: "no-store",
        });
        if (!res.ok) {
          report.errors.push(`SePay API returned HTTP ${res.status}`);
        } else {
          const data = (await res.json()) as { transactions?: SepayApiTransaction[] };
          const list = data.transactions || [];
          transactions = list.map((tx) => ({
            id: tx.id,
            transactionDate: tx.transaction_date,
            accountNumber: tx.account_number,
            content: tx.transaction_content || "",
            transferType: Number(tx.amount_out || 0) > 0 ? "out" : "in",
            transferAmount: Number(tx.amount_in || tx.amount_out || 0),
            referenceCode: tx.reference_number,
          }));
        }
      } catch (err) {
        report.errors.push(err instanceof Error ? err.message : "Failed to fetch SePay API");
      }
    } else {
      report.errors.push("SEPAY_API_TOKEN not configured; only order expiration checks ran");
    }
  }

  report.fetchedTransactions = transactions.length;

  // 3. Process transactions against pending/failed/expired orders
  for (const tx of transactions) {
    const code = extractOrderCode(String(tx.content || tx.description || ""));
    if (!code) continue;

    try {
      const result = await processSepayTransaction(tx, "reconcile");
      if (result.outcome === "upgraded") {
        report.matchedAndUpgraded++;
        report.details.push({
          orderCode: code,
          action: "upgraded_from_reconcile",
          transactionId: result.transactionId,
          message: result.message,
        });
      } else if (result.duplicate || result.outcome === "already_paid") {
        report.alreadyProcessed++;
      } else if (!result.success) {
        report.details.push({
          orderCode: code,
          action: result.outcome,
          transactionId: result.transactionId,
          message: result.message,
        });
      }
    } catch (err) {
      report.errors.push(
        `Error reconciling ${code}: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    }
  }

  // 4. Expire stale pending orders whose expiresAt has passed
  const nowMs = Date.now();
  for (const order of orders) {
    const freshOrder = await getOrder(order.orderCode);
    if (!freshOrder || freshOrder.status !== "pending") continue;
    if (freshOrder.expiresAt && nowMs > Date.parse(freshOrder.expiresAt)) {
      const expired = transitionOrder(freshOrder, "expired", "Order payment window expired");
      await saveOrder(expired);
      report.expiredMarked++;
      report.details.push({
        orderCode: freshOrder.orderCode,
        action: "marked_expired",
      });
      try {
        const client = await clerkClient();
        const u = await client.users.getUser(freshOrder.userId);
        const email = u.emailAddresses[0]?.emailAddress;
        if (email) {
          await sendOrderExpiredEmail({
            to: email,
            userName: `${u.firstName || ""} ${u.lastName || ""}`.trim() || undefined,
            orderCode: freshOrder.orderCode,
            planId: freshOrder.planId,
            amount: freshOrder.amount,
            expiresAt: freshOrder.expiresAt,
          });
        }
      } catch {
        // ignore email errors during reconciliation
      }
    }
  }

  // 5. Persist reconciliation summary
  try {
    await redis.lpush("sepay:reconcile:logs", JSON.stringify(report));
    await redis.ltrim("sepay:reconcile:logs", 0, 99);
    await redis.expire("sepay:reconcile:logs", TX_TTL_SECONDS);
  } catch (err) {
    console.error("[SePay] Failed to save reconcile log:", err);
  }

  return report;
}
