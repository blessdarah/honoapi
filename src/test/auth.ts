import { sign } from "hono/jwt";
import { env } from "../lib/config/env";

export async function signAccessToken(userId: string, email: string) {
  return sign(
    {
      sub: userId,
      email,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60 * 15,
    },
    env.JWT_SECRET,
    "HS256",
  );
}

export function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}
