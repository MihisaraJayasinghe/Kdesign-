import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminToken,
  getAdminCookieOptions,
  getAdminCredentials,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = typeof body?.username === "string" ? body.username.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    const expected = getAdminCredentials();
    if (username !== expected.username || password !== expected.password) {
      return NextResponse.json(
        { error: "Incorrect username or password. Please try again." },
        { status: 401 }
      );
    }

    const token = await createAdminToken(username);
    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://");
    const response = NextResponse.json({ ok: true, username });
    response.cookies.set(
      ADMIN_COOKIE_NAME,
      token,
      getAdminCookieOptions(isHttps)
    );
    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid login request." },
      { status: 400 }
    );
  }
}
