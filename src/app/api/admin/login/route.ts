import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, signAdminToken } from "@/lib/jwt";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EIGHT_HOURS_IN_SECONDS = 8 * 60 * 60;

/**
 * Constant-time string comparison. Length differs => false without calling
 * `timingSafeEqual` (which throws on mismatched buffer lengths).
 */
function safeEqual(value: string, expected: string | undefined): boolean {
  if (!expected) return false;

  const valueBuffer = Buffer.from(value, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");

  if (valueBuffer.length !== expectedBuffer.length) return false;

  return timingSafeEqual(valueBuffer, expectedBuffer);
}

export async function POST(request: NextRequest) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = loginSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Username and password are required." },
      { status: 400 },
    );
  }

  // Evaluate both comparisons so the response time does not reveal which
  // credential was wrong.
  const usernameMatches = safeEqual(
    parsed.data.username,
    process.env.ADMIN_USERNAME,
  );
  const passwordMatches = safeEqual(
    parsed.data.password,
    process.env.ADMIN_PASSWORD,
  );

  if (!usernameMatches || !passwordMatches) {
    return NextResponse.json(
      { error: "Invalid username or password." },
      { status: 401 },
    );
  }

  const token = await signAdminToken();
  const response = NextResponse.json({ ok: true });

  response.cookies.set({
    name: ADMIN_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: EIGHT_HOURS_IN_SECONDS,
  });

  return response;
}
