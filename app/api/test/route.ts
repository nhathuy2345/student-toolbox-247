import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "API đang hoạt động tốt!" });
}