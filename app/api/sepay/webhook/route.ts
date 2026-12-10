import { NextResponse } from "next/server";
import { captureApiError } from "@/lib/monitoring";
import {
  extractOrderCode,
  extractTransactionId,
  logWebhookEvent,
  processSepayTransaction,
  SepayWebhookPayload,
  verifyWebhookAuth,
  verifyWebhookTimestamp,
} from "@/lib/sepay";

export async function POST(req: Request) {
  let rawBody = "";
  let body: SepayWebhookPayload = {};

  try {
    rawBody = await req.text();

    // 1. Verify webhook signature / API key using server-only env vars (fail-closed)
    const authCheck = verifyWebhookAuth(req, rawBody);
    if (!authCheck.valid) {
      await logWebhookEvent({
        authValid: false,
        outcome: `auth_rejected: ${authCheck.reason}`,
        rawPayload: { rawLength: rawBody.length },
      });
      return NextResponse.json(
        { error: authCheck.reason || "Unauthorized" },
        { status: authCheck.statusCode || 401 }
      );
    }

    body = rawBody ? (JSON.parse(rawBody) as SepayWebhookPayload) : {};
    const transactionId = extractTransactionId(body);
    const content = String(body.content || body.description || "");
    const orderCode = extractOrderCode(content) || undefined;
    const transferAmount = Number(body.transferAmount || 0);

    // 2. Anti-replay timestamp validation
    const tsCheck = verifyWebhookTimestamp(req, body);
    if (!tsCheck.valid) {
      await logWebhookEvent({
        authValid: true,
        outcome: `replay_rejected: ${tsCheck.reason}`,
        transactionId,
        orderCode,
        transferAmount,
        transferType: body.transferType,
        gateway: body.gateway,
        transactionDate: body.transactionDate,
        rawPayload: body,
      });
      return NextResponse.json({ error: tsCheck.reason }, { status: 400 });
    }

    // 3. Process transaction idempotently (atomic transaction_id + order lock + state machine)
    const result = await processSepayTransaction(body, "webhook");

    // 4. Persist sanitized payload log for audit & reconciliation
    await logWebhookEvent({
      authValid: true,
      outcome: result.outcome,
      transactionId: result.transactionId,
      orderCode: result.orderCode,
      transferAmount,
      transferType: body.transferType,
      gateway: body.gateway,
      transactionDate: body.transactionDate,
      rawPayload: body,
    });

    if (!result.success && result.outcome === "insufficient_amount") {
      return NextResponse.json(
        {
          success: false,
          outcome: result.outcome,
          orderCode: result.orderCode,
          transactionId: result.transactionId,
          message: result.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: result.success,
      duplicate: Boolean(result.duplicate),
      outcome: result.outcome,
      orderCode: result.orderCode,
      planId: result.planId,
      transactionId: result.transactionId,
      message: result.message,
    });
  } catch (err: unknown) {
    captureApiError(err, { route: "/api/sepay/webhook" });
    const message = err instanceof Error ? err.message : "Webhook error";
    await logWebhookEvent({
      authValid: true,
      outcome: `error: ${message}`,
      rawPayload: body && Object.keys(body).length > 0 ? body : { rawLength: rawBody.length },
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
