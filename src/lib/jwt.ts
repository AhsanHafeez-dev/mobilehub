import { SignJWT, jwtVerify } from "jose";
import { ADMIN_COOKIE } from "@/lib/constants";

const fallbackSecret = "local-development-only-secret-change-me";

function getSecret(): Uint8Array {
  return new TextEncoder().encode(process.env.JWT_SECRET || fallbackSecret);
}

export async function signAdminToken(): Promise<string> {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getSecret());
}

export async function verifyAdminToken(
  token: string | undefined | null,
): Promise<boolean> {
  if (!token) return false;

  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
    });
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export { ADMIN_COOKIE };
