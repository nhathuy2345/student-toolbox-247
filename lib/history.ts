import { redis } from "@/lib/sepay";
import {
  deleteToolResultFromDb,
  insertToolResult,
  isDatabaseConfigured,
  listToolResultsFromDb,
  type StoredResult,
} from "@/lib/db";

const HISTORY_TTL_SECONDS = 60 * 60 * 24 * 7;
const HISTORY_MAX = 100;
const OUTPUT_MAX = 80_000;

export type HistoryItem = StoredResult;

function historyKey(userId: string) {
  return `history:${userId}`;
}

function asText(output: unknown) {
  if (typeof output === "string") return output;
  try {
    return JSON.stringify(output, null, 2);
  } catch {
    return String(output);
  }
}

function parseItem(entry: unknown): HistoryItem | null {
  try {
    const value = typeof entry === "string" ? JSON.parse(entry) : entry;
    if (!value || typeof value !== "object") return null;
    const item = value as Partial<HistoryItem>;
    if (!item.id || !item.output || !item.tool) return null;
    return {
      id: String(item.id),
      userId: String(item.userId || ""),
      tool: String(item.tool),
      title: String(item.title || item.tool),
      output: String(item.output),
      createdAt: String(item.createdAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export async function recordToolResult(
  userId: string | null | undefined,
  tool: string,
  title: string,
  output: unknown
) {
  if (!userId) return;
  const text = asText(output).trim();
  if (!text) return;

  const item: HistoryItem = {
    id: crypto.randomUUID(),
    userId,
    tool,
    title: (title || tool).replace(/\s+/g, " ").trim().slice(0, 140) || tool,
    output: text.slice(0, OUTPUT_MAX),
    createdAt: new Date().toISOString(),
  };

  try {
    const key = historyKey(userId);
    await redis.lpush(key, JSON.stringify(item));
    await redis.ltrim(key, 0, HISTORY_MAX - 1);
    await redis.expire(key, HISTORY_TTL_SECONDS);
  } catch (err) {
    console.error("[history] redis write failed:", err);
  }

  await insertToolResult(item);
}

async function listHotResults(userId: string): Promise<HistoryItem[]> {
  try {
    const raw = await redis.lrange<unknown>(historyKey(userId), 0, HISTORY_MAX - 1);
    return raw.map(parseItem).filter((item): item is HistoryItem => Boolean(item));
  } catch (err) {
    console.error("[history] redis read failed:", err);
    return [];
  }
}

export async function listHistory(userId: string) {
  const [hot, cold] = await Promise.all([listHotResults(userId), listToolResultsFromDb(userId)]);
  const merged = new Map<string, HistoryItem>();
  for (const item of hot) merged.set(item.id, item);
  for (const item of cold) merged.set(item.id, item);
  const items = [...merged.values()].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
  return {
    items,
    durable: isDatabaseConfigured(),
  };
}

export async function deleteHistoryItem(userId: string, id: string) {
  await deleteToolResultFromDb(userId, id);
  try {
    const key = historyKey(userId);
    const raw = await redis.lrange<unknown>(key, 0, HISTORY_MAX - 1);
    const kept = raw
      .map(parseItem)
      .filter((item): item is HistoryItem => item !== null && item.id !== id);
    await redis.del(key);
    if (kept.length > 0) {
      const serialized = [...kept].reverse().map((item) => JSON.stringify(item));
      await redis.lpush(key, ...serialized);
      await redis.expire(key, HISTORY_TTL_SECONDS);
    }
  } catch (err) {
    console.error("[history] redis delete failed:", err);
  }
}
