import {
    pgTable,
    uuid,
    varchar,
    timestamp,
    integer,
} from "drizzle-orm/pg-core";
import * as v from "valibot";

export const users = pgTable("users", {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    name: varchar("name", { length: 255 }).notNull(),
    password: varchar("password", { length: 255 }).notNull(),
    role: varchar("role", { length: 40 }),
    verifiedAt: timestamp("verified_at"),
    tokenVersion: integer("token_version").default(0).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const refreshTokens = pgTable("refresh_tokens", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
        .references(() => users.id)
        .notNull(),
    tokenHash: varchar("token_hash", { length: 255 }).notNull().unique(),
    family: varchar("family", { length: 255 }).notNull(),
    deviceName: varchar("device_name", { length: 255 }),
    ipAddress: varchar("ip_address", { length: 45 }),
    userAgent: varchar("user_agent", { length: 512 }),
    location: varchar("location", { length: 255 }),
    expiresAt: timestamp("expires_at").notNull(),
    revokedAt: timestamp("revoked_at"),
    lastUsedAt: timestamp("last_used_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const verificationTokens = pgTable("verification_tokens", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
        .references(() => users.id)
        .notNull(),
    tokenHash: varchar("token_hash", { length: 255 }).notNull().unique(),
    type: varchar("type", { length: 50 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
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
        v.maxLength(128, "Password must be at most 128 characters long"),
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
    verifiedAt: v.nullable(v.string()),
    createdAt: v.string(),
    updatedAt: v.string(),
});

export const RegisterResponse = v.object({
    message: v.string(),
});

export const LoginResponse = v.object({
    accessToken: v.string(),
    refreshToken: v.string(),
    expiresIn: v.number(),
    user: UserResponse,
});

export const RefreshResponse = v.object({
    accessToken: v.string(),
    refreshToken: v.string(),
    expiresIn: v.number(),
});

export const SessionResponse = v.object({
    id: v.string(),
    device: v.optional(v.string()),
    ip: v.optional(v.string()),
    location: v.optional(v.string()),
    current: v.boolean(),
    lastActive: v.optional(v.string()),
    createdAt: v.string(),
});

export const SessionsListResponse = v.object({
    sessions: v.array(SessionResponse),
});

export const MessageResponse = v.object({
    message: v.string(),
});

export const ChangePasswordSchema = v.object({
    currentPassword: v.pipe(v.string(), v.nonEmpty()),
    newPassword: v.pipe(
        v.string(),
        v.nonEmpty(),
        v.minLength(8, "Password must be at least 8 characters long"),
        v.maxLength(128, "Password must be at most 128 characters long"),
    ),
});

export const ForgotPasswordSchema = v.object({
    email: v.pipe(
        v.string(),
        v.nonEmpty("Email is required"),
        v.email("Invalid email"),
    ),
});

export const ResetPasswordSchema = v.object({
    token: v.pipe(v.string(), v.nonEmpty()),
    newPassword: v.pipe(
        v.string(),
        v.nonEmpty(),
        v.minLength(8, "Password must be at least 8 characters long"),
        v.maxLength(128, "Password must be at most 128 characters long"),
    ),
});

export const VerifyEmailSchema = v.object({
    token: v.pipe(v.string(), v.nonEmpty()),
});

export const ResendVerificationSchema = v.object({
    email: v.pipe(
        v.string(),
        v.nonEmpty("Email is required"),
        v.email("Invalid email"),
    ),
});

export const RefreshTokenSchema = v.object({
    refreshToken: v.pipe(v.string(), v.nonEmpty()),
});

export const InvalidateSessionsSchema = v.object({
    token: v.pipe(v.string(), v.nonEmpty()),
});
