import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { storageStatus } from "@/lib/db";
import { isStalePending, listAllOrders, pendingAgeMinutes } from "@/lib/orders-query";

export const dynamic = "force-dynamic";

export async function GET() {
  const cookieStore = await cookies();
  if (cookieStore.get("st_admin_session")?.value !== "authenticated") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await listAllOrders();
  const decorated = orders.map((order) => ({
    ...order,
    ageMinutes: pendingAgeMinutes(order),
    stale: isStalePending(order),
  }));

  return NextResponse.json({
    orders: decorated,
    staleCount: decorated.filter((order) => order.stale).length,
    storage: storageStatus(),
  });
}
