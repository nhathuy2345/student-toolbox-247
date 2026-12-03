import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const ADMIN_EMAIL = "nhathuy@gmail.com";
const ADMIN_PASS = "nhathuy2345";
const COOKIE_NAME = "st_admin_session";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return NextResponse.json({ authenticated: token === "authenticated" });
}

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (
      typeof email === "string" &&
      typeof password === "string" &&
      email.trim().toLowerCase() === ADMIN_EMAIL &&
      password === ADMIN_PASS
    ) {
      const res = NextResponse.json({ success: true });
      res.cookies.set(COOKIE_NAME, "authenticated", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 ngày
      });
      return res;
    }

    return NextResponse.json(
      { error: "Sai tài khoản hoặc mật khẩu Admin." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
