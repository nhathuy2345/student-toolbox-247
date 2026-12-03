import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { promises as fs } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const FEEDBACK_FILE = path.join(DATA_DIR, "feedbacks.json");

export interface FeedbackItem {
  id: string;
  rating: number;
  feedback: string;
  userEmail: string;
  createdAt: string;
}

async function readFeedbacks(): Promise<FeedbackItem[]> {
  try {
    const raw = await fs.readFile(FEEDBACK_FILE, "utf-8");
    return JSON.parse(raw) as FeedbackItem[];
  } catch {
    return [];
  }
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Vui lòng đăng nhập để xem góp ý." }, { status: 401 });
    }

    const feedbacks = await readFeedbacks();
    return NextResponse.json({ feedbacks });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { rating, feedback } = await req.json();
    const cleanFeedback = typeof feedback === "string" ? feedback.trim() : "";
    const safeRating = Math.min(Math.max(Number(rating) || 5, 1), 5);

    if (!cleanFeedback && !rating) {
      return NextResponse.json({ error: "Vui lòng nhập góp ý hoặc chọn số sao." }, { status: 400 });
    }

    const user = await currentUser();
    const userEmail =
      user?.emailAddresses?.[0]?.emailAddress || "Khách (chưa đăng nhập)";

    const existing = await readFeedbacks();
    const newItem: FeedbackItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      rating: safeRating,
      feedback: cleanFeedback || "(Không có nội dung văn bản)",
      userEmail,
      createdAt: new Date().toISOString(),
    };

    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(FEEDBACK_FILE, JSON.stringify([newItem, ...existing], null, 2), "utf-8");

    return NextResponse.json({ success: true, item: newItem });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi lưu góp ý";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
