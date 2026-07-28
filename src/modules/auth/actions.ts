import { eq } from "drizzle-orm";
import { sign } from "hono/jwt";
import { type DrizzleDb } from "../../db";
import { users, type CreateUserInput, type LoginInput } from "./auth.schema";
import { env } from "../../lib/config/env";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from "../../lib/errors/app-error";

type Ctx = { db: DrizzleDb };

export async function registerUser(ctx: Ctx, input: CreateUserInput) {
  const [existing] = await ctx.db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (existing) {
    throw new ConflictError("Account already exists");
  }

  const hashedPassword = await Bun.password.hash(input.password, {
    algorithm: "argon2d",
  });

  const [user] = await ctx.db
    .insert(users)
    .values({ ...input, password: hashedPassword })
    .returning();

  if (!user) {
    throw new Error("Failed to create user");
  }

  return user;
}

export async function loginUser(
  ctx: Ctx,
  input: LoginInput,
): Promise<Omit<User, "passwored">> {
  const [user] = await ctx.db
    .select()
    .from(users)
    .where(eq(users.email, input.email));

  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const isMatch = await Bun.password.verify(input.password, user.password);
  if (!isMatch) {
    throw new UnauthorizedError("Invalid email or password");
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

  return { token, user };
}

export async function getProfile(ctx: Ctx, email: string) {
  const [user] = await ctx.db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    throw new NotFoundError("User", email);
  }

  return user;
}
