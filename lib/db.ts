import { Pool } from "pg";
import { Redis } from "@upstash/redis";
import type { OrderData } from "@/lib/sepay";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export interface AiHistoryItem {
  id: string;
  userId: string;
  tool: string;
  title: string;
  inputPreview: string;
  output: string;
  createdAt: string;
}

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;

let pool: Pool | null = null;
let schemaInitialized = false;

function getPool(): Pool | null {
  if (!connectionString) return null;
  if (!pool) {
    pool = new Pool({
      connectionString,
      ssl: connectionString.includes("localhost") ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return pool;
}

async function ensureSchema(db: Pool) {
  if (schemaInitialized) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS sepay_orders (
      order_code TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      status TEXT NOT NULL,
      transaction_id TEXT,
      created_at TIMESTAMPTZ NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      paid_at TIMESTAMPTZ,
      failed_at TIMESTAMPTZ,
      refunded_at TIMESTAMPTZ,
      history JSONB NOT NULL DEFAULT '[]'::jsonb
    );
    CREATE INDEX IF NOT EXISTS idx_sepay_orders_user ON sepay_orders (user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS ai_history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      tool TEXT NOT NULL,
      title TEXT NOT NULL,
      input_preview TEXT NOT NULL,
      output TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_ai_history_user ON ai_history (user_id, created_at DESC);
  `);
  schemaInitialized = true;
}

export function getStorageBackend(): "postgres" | "redis-persistent" {
  return connectionString ? "postgres" : "redis-persistent";
}

export function storageStatus() {
  return {
    postgresConfigured: Boolean(connectionString),
    backend: getStorageBackend(),
  };
}

export async function upsertColdOrder(order: OrderData): Promise<void> {
  const db = getPool();
  if (db) {
    try {
      await ensureSchema(db);
      await db.query(
        `INSERT INTO sepay_orders (
          order_code, user_id, plan_id, amount, status, transaction_id,
          created_at, expires_at, paid_at, failed_at, refunded_at, history
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb)
        ON CONFLICT (order_code) DO UPDATE SET
          status = EXCLUDED.status,
          transaction_id = COALESCE(EXCLUDED.transaction_id, sepay_orders.transaction_id),
          paid_at = COALESCE(EXCLUDED.paid_at, sepay_orders.paid_at),
          failed_at = COALESCE(EXCLUDED.failed_at, sepay_orders.failed_at),
          refunded_at = COALESCE(EXCLUDED.refunded_at, sepay_orders.refunded_at),
          history = EXCLUDED.history`,
        [
          order.orderCode,
          order.userId,
          order.planId,
          order.amount,
          order.status,
          order.transactionId || null,
          order.createdAt,
          order.expiresAt,
          order.paidAt || null,
          order.failedAt || null,
          order.refundedAt || null,
          JSON.stringify(order.history || []),
        ]
      );
      return;
    } catch (err) {
      console.error("[DB] Postgres upsertColdOrder failed, falling back to Redis:", err);
    }
  }

  // Permanent Redis cold-tier fallback (no TTL)
  const serialized = JSON.stringify(order);
  await Promise.all([
    redis.hset("cold:orders:by_code", { [order.orderCode]: serialized }),
    redis.sadd(`cold:orders:user:${order.userId}`, order.orderCode),
  ]);
}

function mapPgOrder(row: Record<string, unknown>): OrderData {
  return {
    orderCode: String(row.order_code),
    userId: String(row.user_id),
    planId: row.plan_id as OrderData["planId"],
    amount: Number(row.amount),
    status: row.status as OrderData["status"],
    transactionId: row.transaction_id ? String(row.transaction_id) : undefined,
    createdAt: new Date(String(row.created_at)).toISOString(),
    expiresAt: new Date(String(row.expires_at)).toISOString(),
    paidAt: row.paid_at ? new Date(String(row.paid_at)).toISOString() : undefined,
    failedAt: row.failed_at ? new Date(String(row.failed_at)).toISOString() : undefined,
    refundedAt: row.refunded_at ? new Date(String(row.refunded_at)).toISOString() : undefined,
    history: Array.isArray(row.history) ? (row.history as OrderData["history"]) : [],
  };
}

export async function getUserOrders(userId: string): Promise<OrderData[]> {
  const db = getPool();
  if (db) {
    try {
      await ensureSchema(db);
      const res = await db.query(
        `SELECT * FROM sepay_orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
        [userId]
      );
      return res.rows.map(mapPgOrder);
    } catch (err) {
      console.error("[DB] Postgres getUserOrders failed, falling back to Redis:", err);
    }
  }

  const codes = await redis.smembers(`cold:orders:user:${userId}`);
  const orders: OrderData[] = [];
  if (codes.length > 0) {
    const rawMap = await redis.hmget<Record<string, string | OrderData>>("cold:orders:by_code", ...codes);
    if (rawMap) {
      for (const val of Object.values(rawMap)) {
        if (!val) continue;
        orders.push(typeof val === "string" ? (JSON.parse(val) as OrderData) : val);
      }
    }
  }
  return orders.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export async function getAllOrders(limit = 100): Promise<OrderData[]> {
  const db = getPool();
  if (db) {
    try {
      await ensureSchema(db);
      const res = await db.query(
        `SELECT * FROM sepay_orders ORDER BY created_at DESC LIMIT $1`,
        [limit]
      );
      return res.rows.map(mapPgOrder);
    } catch (err) {
      console.error("[DB] Postgres getAllOrders failed, falling back to Redis:", err);
    }
  }

  const rawAll = await redis.hgetall<Record<string, string | OrderData>>("cold:orders:by_code");
  const byCode = new Map<string, OrderData>();
  if (rawAll) {
    for (const [code, val] of Object.entries(rawAll)) {
      if (!val) continue;
      byCode.set(code, typeof val === "string" ? (JSON.parse(val) as OrderData) : val);
    }
  }

  // Merge any hot Redis orders not yet in cold hash
  let cursor = "0";
  do {
    const [nextCursor, keys] = await redis.scan(cursor, { match: "sepay:order:*", count: 100 });
    cursor = String(nextCursor);
    for (const key of keys) {
      const raw = await redis.get<string | OrderData>(key);
      if (!raw) continue;
      const ord = typeof raw === "string" ? (JSON.parse(raw) as OrderData) : raw;
      const code = ord.orderCode || key.replace("sepay:order:", "");
      if (!byCode.has(code)) {
        byCode.set(code, { ...ord, orderCode: code, history: ord.history || [] });
      }
    }
  } while (cursor !== "0");

  return Array.from(byCode.values())
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, limit);
}

export const persistOrder = upsertColdOrder;
export async function listPersistedOrders(userId?: string): Promise<OrderData[]> {
  return userId ? getUserOrders(userId) : getAllOrders(100);
}

export interface StoredResult {
  id: string;
  userId: string;
  tool: string;
  title: string;
  output: string;
  createdAt: string;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(connectionString);
}

export async function insertToolResult(item: StoredResult): Promise<void> {
  await saveAiHistory({
    userId: item.userId,
    tool: item.tool,
    title: item.title,
    inputPreview: "",
    output: item.output,
  });
}

export async function listToolResultsFromDb(userId: string, limit = 50): Promise<StoredResult[]> {
  const items = await getAiHistory(userId, limit);
  return items.map((i) => ({
    id: i.id,
    userId: i.userId,
    tool: i.tool,
    title: i.title,
    output: i.output,
    createdAt: i.createdAt,
  }));
}

export async function deleteToolResultFromDb(userId: string, id: string): Promise<void> {
  await deleteAiHistory(userId, id);
}

export async function saveAiHistory(
  item: Omit<AiHistoryItem, "id" | "createdAt">
): Promise<AiHistoryItem> {
  const fullItem: AiHistoryItem = {
    id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    ...item,
  };

  const db = getPool();
  if (db) {
    try {
      await ensureSchema(db);
      await db.query(
        `INSERT INTO ai_history (id, user_id, tool, title, input_preview, output, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          fullItem.id,
          fullItem.userId,
          fullItem.tool,
          fullItem.title,
          fullItem.inputPreview,
          fullItem.output,
          fullItem.createdAt,
        ]
      );
      return fullItem;
    } catch (err) {
      console.error("[DB] Postgres saveAiHistory failed, falling back to Redis:", err);
    }
  }

  const key = `cold:history:user:${fullItem.userId}`;
  await redis.lpush(key, JSON.stringify(fullItem));
  await redis.ltrim(key, 0, 99);
  return fullItem;
}

export async function getAiHistory(userId: string, limit = 50): Promise<AiHistoryItem[]> {
  const db = getPool();
  if (db) {
    try {
      await ensureSchema(db);
      const res = await db.query(
        `SELECT id, user_id, tool, title, input_preview, output, created_at
         FROM ai_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
        [userId, limit]
      );
      return res.rows.map((r) => ({
        id: String(r.id),
        userId: String(r.user_id),
        tool: String(r.tool),
        title: String(r.title),
        inputPreview: String(r.input_preview),
        output: String(r.output),
        createdAt: new Date(String(r.created_at)).toISOString(),
      }));
    } catch (err) {
      console.error("[DB] Postgres getAiHistory failed, falling back to Redis:", err);
    }
  }

  const rawList = await redis.lrange<string | AiHistoryItem>(`cold:history:user:${userId}`, 0, limit - 1);
  return rawList.map((entry) => (typeof entry === "string" ? (JSON.parse(entry) as AiHistoryItem) : entry));
}

export async function deleteAiHistory(userId: string, id: string): Promise<void> {
  const db = getPool();
  if (db) {
    try {
      await ensureSchema(db);
      await db.query(`DELETE FROM ai_history WHERE id = $1 AND user_id = $2`, [id, userId]);
      return;
    } catch (err) {
      console.error("[DB] Postgres deleteAiHistory failed, falling back to Redis:", err);
    }
  }

  const key = `cold:history:user:${userId}`;
  const items = await getAiHistory(userId, 100);
  const filtered = items.filter((item) => item.id !== id);
  await redis.del(key);
  if (filtered.length > 0) {
    await redis.rpush(key, ...filtered.map((item) => JSON.stringify(item)));
  }
}
