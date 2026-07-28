import { pgTable, uuid, varchar, timestamp } from "drizzle-orm/pg-core";
import * as v from "valibot";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  password: varchar("password", { length: 255 }).notNull(),
  role: varchar("role", { length: 40 }),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type CreateUserInput = v.InferOutput<typeof SignupSchema>;
export type LoginInput = v.InferOutput<typeof LoginSchema>;

export const SignupSchema = v.object({
  email: v.pipe(
    v.string(),
    v.nonEmpty("Email is required"),
    v.email("Invalid email"),
  ),
  name: v.pipe(v.string(), v.nonEmpty()),
  password: v.pipe(
    v.string(),
    v.nonEmpty(),
    v.minLength(8, "Password must be at least 8 characters long"),
  ),
});

export const LoginSchema = v.object({
  email: v.pipe(
    v.string(),
    v.nonEmpty("Email is required"),
    v.email("Invalid email"),
  ),
  password: v.pipe(v.string(), v.nonEmpty()),
});

export const UserResponse = v.object({
  id: v.string(),
  email: v.string(),
  name: v.string(),
  role: v.optional(v.string()),
  verifiedAt: v.optional(v.string()),
  createdAt: v.string(),
  updatedAt: v.string(),
});

export const RegisterResponse = v.object({
  user: UserResponse,
});

export const LoginResponse = v.object({
  token: v.string(),
  user: UserResponse,
});
