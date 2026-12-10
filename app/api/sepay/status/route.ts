import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { getOrder, saveOrder, transitionOrder } from "@/lib/sepay";
import { sendOrderExpiredEmail } from "@/lib/email";

export async function GET(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const orderCode = searchParams.get("orderCode")?.toUpperCase();
    if (!orderCode) {
      return NextResponse.json({ error: "Missing orderCode" }, { status: 400 });
    }

    let order = await getOrder(orderCode);
    if (!order) {
      return NextResponse.json({ status: "expired" });
    }

    if (order.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Transition pending -> expired if payment window elapsed
    if (order.status === "pending" && order.expiresAt && Date.now() > Date.parse(order.expiresAt)) {
      order = transitionOrder(order, "expired", "Payment window expired on status poll");
      await saveOrder(order);
      const expiredOrder = order;
      clerkClient()
        .then((client) => client.users.getUser(expiredOrder.userId))
        .then((u) => {
          const email = u.emailAddresses[0]?.emailAddress;
          if (!email) return;
          return sendOrderExpiredEmail({
            to: email,
            userName: `${u.firstName || ""} ${u.lastName || ""}`.trim() || undefined,
            orderCode: expiredOrder.orderCode,
            planId: expiredOrder.planId,
            amount: expiredOrder.amount,
            expiresAt: expiredOrder.expiresAt,
          });
        })
        .catch(() => {});
    }

    return NextResponse.json({
      status: order.status,
      planId: order.planId,
      expiresAt: order.expiresAt,
      paidAt: order.paidAt,
      transactionId: order.transactionId,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Status check error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
