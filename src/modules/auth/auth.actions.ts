import { eq } from "drizzle-orm";
import { sign } from "hono/jwt";
import { type DrizzleDb } from "../../db";
import { users, type CreateUserInput, type LoginInput } from "./auth.schema";
import { env } from "../../lib/config/env";
import { problems } from "../../lib/errors/problems";
import type { Logger } from "../../lib/logger";

type Ctx = { db: DrizzleDb; logger?: Logger | null };

export async function registerUser(ctx: Ctx, input: CreateUserInput) {
  const [existing] = await ctx.db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (existing) {
    ctx.logger?.warn({
      message: "Account already exists",
      event: "auth.register.conflict",
      email: input.email,
    });
    throw problems.create("CONFLICT", { detail: "Account already exists" });
  }

  const hashedPassword = await Bun.password.hash(input.password, {
    algorithm: "argon2d",
  });

  // count if total records is zero then create admin role
  const total = await ctx.db.$count(users);
  if (total == 0) {
    ctx.logger?.info({
      message: "Creating admin user",
      event: "auth.register.admin",
      email: input.email,
    });
  }

  const [user] = await ctx.db
    .insert(users)
    .values({
      ...input,
      password: hashedPassword,
      role: total == 0 ? "admin" : null,
    })
    .returning();

  if (!user) {
    ctx.logger?.error({
      message: "Failed to create user",
      event: "auth.register.failed",
      email: input.email,
    });
    throw new Error("Failed to create user");
  }

  ctx.logger?.info({
    message: "User registered",
    event: "auth.register.success",
    userId: user.id,
    email: input.email,
  });

  return user;
}

export async function loginUser(ctx: Ctx, input: LoginInput) {
  const [user] = await ctx.db
    .select()
    .from(users)
    .where(eq(users.email, input.email));

  if (!user) {
    ctx.logger?.warn({
      message: `Account doesn't exist for email: ${input.email}`,
      event: "auth.login.invalid",
      email: input.email,
    });
    throw problems.create("UNAUTHORIZED", {
      detail: "Invalid email or password",
    });
  }

  const isMatch = await Bun.password.verify(input.password, user.password);
  if (!isMatch) {
    ctx.logger?.warn({
      message: "Invalid email or password",
      event: "auth.login.invalid",
      email: input.email,
    });
    throw problems.create("UNAUTHORIZED", {
      detail: "Invalid email or password",
    });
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

  ctx.logger?.info({
    message: "User logged in",
    event: "auth.login.success",
    userId: user.id,
    email: input.email,
  });

  return { token, user };
}

export async function getProfile(ctx: Ctx, email: string) {
  const [user] = await ctx.db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    ctx.logger?.warn({
      message: `User not found: ${email}`,
      event: "auth.profile.not_found",
      email: email,
    });
    throw problems.create("NOT_FOUND", { detail: `User not found: ${email}` });
  }

  ctx.logger?.info({
    message: "User profile fetched",
    event: "auth.profile.success",
    userId: user.id,
    email: email,
  });
  return user;
}
