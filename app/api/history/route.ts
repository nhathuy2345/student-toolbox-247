import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { deleteAiHistory, getAiHistory, saveAiHistory } from "@/lib/db";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const items = await getAiHistory(userId, 50);
    return NextResponse.json({ items });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "History load error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      tool?: string;
      title?: string;
      inputPreview?: string;
      output?: string;
    };

    if (!body.tool || !body.output) {
      return NextResponse.json({ error: "Missing tool or output" }, { status: 400 });
    }

    const saved = await saveAiHistory({
      userId,
      tool: body.tool.slice(0, 60),
      title: (body.title || body.tool).slice(0, 120),
      inputPreview: (body.inputPreview || "").slice(0, 240),
      output: body.output.slice(0, 50000),
    });

    return NextResponse.json({ item: saved });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "History save error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    await deleteAiHistory(userId, id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "History delete error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
