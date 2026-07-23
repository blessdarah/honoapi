import { db } from "../../../db";
import { eq } from "drizzle-orm";
import { users } from "../../../db/schema";
import { sign } from "hono/jwt";
import { env } from "../../../common/config/env";
import { LoginInput } from "../users.schema";
import { HTTPException } from "hono/http-exception";

export async function login(input: LoginInput): Promise<string> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email));

  if (!user) {
    throw new HTTPException(401, { message: "Invalid email or password" });
  }

  const isMatch = await Bun.password.verify(input.password, user.password);
  if (!isMatch) {
    throw new HTTPException(401, { message: "Invalid email or password" });
  }

  const token = await sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    },
    env.JWT_SECRET,
  );

  return token;
}
