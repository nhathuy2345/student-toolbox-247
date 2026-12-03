import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { readAdminConfig, writeAdminConfig, AdminConfig } from "@/lib/admin-config";

export async function GET() {
  try {
    const config = await readAdminConfig();
    return NextResponse.json(config);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi đọc cấu hình";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
    }

    const body = await req.json();
    const config: AdminConfig = await readAdminConfig();

    if (body.action === "toggle_tool") {
      const { toolId, enabled } = body;
      config.tools = config.tools.map((t) =>
        t.id === toolId ? { ...t, enabled: Boolean(enabled) } : t
      );
      await writeAdminConfig(config);
      return NextResponse.json({ success: true, config });
    }

    if (body.action === "update_plan") {
      const { planId, name, price, description } = body;
      config.plans = config.plans.map((p) =>
        p.id === planId
          ? {
              ...p,
              name: typeof name === "string" && name.trim() ? name.trim() : p.name,
              price: typeof price === "string" && price.trim() ? price.trim() : p.price,
              description: typeof description === "string" ? description.trim() : p.description,
            }
          : p
      );
      await writeAdminConfig(config);
      return NextResponse.json({ success: true, config });
    }

    return NextResponse.json({ error: "Hành động không hợp lệ." }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi cập nhật cấu hình";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
