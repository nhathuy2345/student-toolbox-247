import { listPersistedOrders } from "@/lib/db";
import { listRedisOrders, type OrderData } from "@/lib/sepay";

function asOrder(value: unknown): OrderData | null {
  if (!value || typeof value !== "object") return null;
  const order = value as OrderData;
  if (!order.orderCode || !order.userId || !order.status) return null;
  return { ...order, history: order.history || [] };
}

/** Redis wins when both copies exist so live status stays ahead of the cold row. */
export function mergeOrders(hot: OrderData[], cold: OrderData[]) {
  const map = new Map<string, OrderData>();
  for (const order of cold) map.set(order.orderCode.toUpperCase(), order);
  for (const order of hot) map.set(order.orderCode.toUpperCase(), order);
  return [...map.values()].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

async function coldOrders(userId?: string) {
  const payloads = await listPersistedOrders(userId);
  return payloads.map(asOrder).filter((order): order is OrderData => Boolean(order));
}

export async function listOrdersForUser(userId: string) {
  const [hot, cold] = await Promise.all([
    listRedisOrders().catch(() => [] as OrderData[]),
    coldOrders(userId),
  ]);
  return mergeOrders(
    hot.filter((order) => order.userId === userId),
    cold
  );
}

export async function listAllOrders() {
  const [hot, cold] = await Promise.all([
    listRedisOrders().catch(() => [] as OrderData[]),
    coldOrders(),
  ]);
  return mergeOrders(hot, cold);
}

export function pendingAgeMinutes(order: OrderData) {
  const created = Date.parse(order.createdAt);
  if (Number.isNaN(created)) return 0;
  return Math.max(0, Math.round((Date.now() - created) / 60000));
}

export function isStalePending(order: OrderData) {
  return order.status === "pending" && pendingAgeMinutes(order) >= 30;
}
