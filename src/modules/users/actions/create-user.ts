import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { users } from "../../../db/schema";
import { CreateUserInput } from "../users.schema";
import { HTTPException } from "hono/http-exception";

export async function createUser(input: CreateUserInput) {
  const [oldUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (oldUser) {
    throw new HTTPException(409, { message: "Account already exists" });
  }

  const hashedPassword = await Bun.password.hash(input.password, {
    algorithm: "argon2d",
  });

  const [user] = await db
    .insert(users)
    .values({ ...input, password: hashedPassword })
    .returning();

  if (!user) {
    throw new HTTPException(500, { message: "Failed to create user" });
  }

  //TODO: dispatch welcome email

  return user;
}
