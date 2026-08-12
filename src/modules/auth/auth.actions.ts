import { eq, and, isNull } from "drizzle-orm";
import { type DrizzleDb } from "../../db";
import {
    users,
    refreshTokens,
    type CreateUserInput,
    type LoginInput,
} from "./auth.schema";
import { problems } from "../../lib/errors/problems";
import { redis } from "../../lib/queue/redis";
import { mailQueue } from "../../lib/queue/bullmq";
import { cacheUserRoles, invalidateUserRoles } from "./auth.cache";
import {
    generateAccessToken,
    generateRefreshToken,
    hashToken,
    createRefreshTokenRow,
    generateVerificationToken,
    revokeAllUserTokens,
    detectTokenReuse,
    validateRefreshToken,
    performTokenRotation,
    validateAndConsumeToken,
    invalidatePendingTokens,
    revokeSpecificToken,
    getUserActiveSessions,
} from "./auth.tokens";
import type { Logger } from "../../lib/logger";

type Ctx = { db: DrizzleDb; logger?: Logger | null };
type DeviceInfo = {
    deviceName?: string;
    ipAddress?: string;
    userAgent?: string;
    location?: string;
};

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

    const total = await ctx.db.$count(users);

    const [user] = await ctx.db
        .insert(users)
        .values({
            email: input.email,
            name: input.name,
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

    const verificationToken = await generateVerificationToken(
        ctx.db,
        user.id,
        "email_verify",
        24 * 60,
    );

    await mailQueue.add("welcome-email", {
        userId: user.id,
        email: user.email,
        name: user.name,
    });

    await mailQueue.add("verification-email", {
        userId: user.id,
        email: user.email,
        name: user.name,
        token: verificationToken,
    });

    return user;
}

export async function loginUser(
    ctx: Ctx,
    input: LoginInput,
    deviceInfo?: DeviceInfo,
) {
    const lockKey = `login_failed:${input.email}`;
    const locked = await redis.get(`account_locked:${input.email}`);
    if (locked) {
        const ttl = await redis.ttl(`account_locked:${input.email}`);
        ctx.logger?.warn({
            message: "Account locked",
            event: "auth.login.locked",
            email: input.email,
        });
        throw problems.create("ACCOUNT_LOCKED", {
            detail: "Account is temporarily locked due to too many failed attempts",
            retryAfter: ttl > 0 ? ttl : 900,
        });
    }

    const [user] = await ctx.db
        .select()
        .from(users)
        .where(eq(users.email, input.email));

    if (!user) {
        ctx.logger?.warn({
            message: "Account not found",
            event: "auth.login.invalid",
            email: input.email,
        });
        throw problems.create("UNAUTHORIZED", {
            detail: "Invalid email or password",
        });
    }

    if (!user.verifiedAt) {
        ctx.logger?.warn({
            message: "Unverified email login attempt",
            event: "auth.login.unverified",
            email: input.email,
        });
        throw problems.create("EMAIL_NOT_VERIFIED", {
            detail: "Please verify your email before logging in",
        });
    }

    const isMatch = await Bun.password.verify(input.password, user.password);
    if (!isMatch) {
        const attempts = await redis.incr(lockKey);
        if (attempts === 1) {
            await redis.expire(lockKey, 60 * 15);
        }
        if (attempts >= 5) {
            await redis.set(
                `account_locked:${input.email}`,
                "1",
                "EX",
                60 * 15,
            );
            ctx.logger?.warn({
                message: "Account locked after repeated failures",
                event: "auth.login.locked",
                email: input.email,
                attempts,
            });
            throw problems.create("ACCOUNT_LOCKED", {
                detail: "Account has been locked due to too many failed attempts",
                retryAfter: 900,
            });
        }
        ctx.logger?.warn({
            message: "Invalid password",
            event: "auth.login.invalid",
            email: input.email,
        });
        throw problems.create("UNAUTHORIZED", {
            detail: "Invalid email or password",
        });
    }

    await redis.del(lockKey);
    await redis.del(`account_locked:${input.email}`);

    if (deviceInfo?.deviceName || deviceInfo?.ipAddress) {
        const existingSessions = await ctx.db
            .select({
                deviceName: refreshTokens.deviceName,
                ipAddress: refreshTokens.ipAddress,
            })
            .from(refreshTokens)
            .where(
                and(
                    eq(refreshTokens.userId, user.id),
                    isNull(refreshTokens.revokedAt),
                ),
            );

        const isNewDevice = !existingSessions.some(
            (s) =>
                s.deviceName === deviceInfo.deviceName &&
                s.ipAddress === deviceInfo.ipAddress,
        );

        if (isNewDevice || existingSessions.length === 0) {
            const invalidateToken = await generateVerificationToken(
                ctx.db,
                user.id,
                "session_invalidate",
                15,
            );

            await mailQueue.add("login-notification", {
                userId: user.id,
                email: user.email,
                name: user.name,
                deviceName: deviceInfo.deviceName,
                ipAddress: deviceInfo.ipAddress,
                location: deviceInfo.location,
                token: invalidateToken,
            });
        }
    }

    const accessToken = await generateAccessToken(user.id, user.email);
    const rawRefreshToken = generateRefreshToken();
    const hashedRefreshToken = hashToken(rawRefreshToken);
    const family = generateRefreshToken();

    await createRefreshTokenRow(
        ctx.db,
        user.id,
        hashedRefreshToken,
        family,
        deviceInfo ?? {},
    );

    const roles: string[] = user.role ? [user.role] : [];
    await cacheUserRoles(redis, user.id, roles);

    return {
        accessToken,
        refreshToken: rawRefreshToken,
        expiresIn: 900,
        user,
    };
}

export async function getProfile(ctx: Ctx, email: string) {
    const [user] = await ctx.db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    if (!user) {
        ctx.logger?.warn({
            message: "User not found",
            event: "auth.profile.not_found",
            email,
        });
        throw problems.create("NOT_FOUND", {
            detail: `User not found: ${email}`,
        });
    }
    return user;
}

export async function changePassword(
    ctx: Ctx,
    userId: string,
    currentPassword: string,
    newPassword: string,
    deviceInfo?: DeviceInfo,
) {
    const [user] = await ctx.db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

    if (!user) {
        ctx.logger?.warn({
            message: "User not found for password change",
            event: "auth.change_password.not_found",
            userId,
        });
        throw problems.create("NOT_FOUND", { detail: "User not found" });
    }

    const isMatch = await Bun.password.verify(currentPassword, user.password);
    if (!isMatch) {
        ctx.logger?.warn({
            message: "Invalid current password",
            event: "auth.change_password.invalid",
            userId,
        });
        throw problems.create("UNAUTHORIZED", {
            detail: "Current password is incorrect",
        });
    }

    const hashedPassword = await Bun.password.hash(newPassword, {
        algorithm: "argon2d",
    });

    await ctx.db
        .update(users)
        .set({
            password: hashedPassword,
            tokenVersion: user.tokenVersion + 1,
        })
        .where(eq(users.id, userId));

    await revokeAllUserTokens(ctx.db, userId);

    const accessToken = await generateAccessToken(user.id, user.email);
    const rawRefreshToken = generateRefreshToken();
    const hashedRefreshToken = hashToken(rawRefreshToken);
    const family = generateRefreshToken();
    await createRefreshTokenRow(
        ctx.db,
        user.id,
        hashedRefreshToken,
        family,
        deviceInfo ?? {},
    );

    return {
        accessToken,
        refreshToken: rawRefreshToken,
        expiresIn: 900,
    };
}

export async function verifyEmail(ctx: Ctx, token: string) {
    const hashedToken = hashToken(token);
    const row = await validateAndConsumeToken(
        ctx.db,
        hashedToken,
        "email_verify",
    );

    if (!row) {
        throw problems.create("NOT_FOUND", {
            detail: "Invalid verification token",
        });
    }
    if (new Date() > row.expiresAt) {
        throw problems.create("NOT_FOUND", {
            detail: "Verification token has expired",
        });
    }

    await ctx.db
        .update(users)
        .set({ verifiedAt: new Date() })
        .where(eq(users.id, row.userId));
}

export async function resendVerification(ctx: Ctx, email: string) {
    const [user] = await ctx.db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    if (!user) return;

    await invalidatePendingTokens(ctx.db, user.id, "email_verify");
    const newToken = await generateVerificationToken(
        ctx.db,
        user.id,
        "email_verify",
        24 * 60,
    );

    await mailQueue.add("verification-email", {
        userId: user.id,
        email: user.email,
        name: user.name,
        token: newToken,
    });
}

export async function forgotPassword(ctx: Ctx, email: string) {
    const [user] = await ctx.db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    if (!user) return;

    const resetToken = await generateVerificationToken(
        ctx.db,
        user.id,
        "password_reset",
        60,
    );

    await mailQueue.add("password-reset-email", {
        userId: user.id,
        email: user.email,
        name: user.name,
        token: resetToken,
    });
}

export async function resetPassword(
    ctx: Ctx,
    token: string,
    newPassword: string,
) {
    const hashedToken = hashToken(token);
    const row = await validateAndConsumeToken(
        ctx.db,
        hashedToken,
        "password_reset",
    );

    if (!row) {
        ctx.logger?.warn({
            message: "Invalid reset token",
            event: "auth.reset_password.invalid_token",
        });
        throw problems.create("NOT_FOUND", { detail: "Invalid reset token" });
    }
    if (new Date() > row.expiresAt) {
        ctx.logger?.warn({
            message: "Reset token expired",
            event: "auth.reset_password.expired_token",
        });
        throw problems.create("NOT_FOUND", {
            detail: "Reset token has expired",
        });
    }

    const hashedPassword = await Bun.password.hash(newPassword, {
        algorithm: "argon2d",
    });

    const [user] = await ctx.db
        .select({ tokenVersion: users.tokenVersion })
        .from(users)
        .where(eq(users.id, row.userId))
        .limit(1);

    await ctx.db
        .update(users)
        .set({
            password: hashedPassword,
            tokenVersion: (user?.tokenVersion ?? 0) + 1,
        })
        .where(eq(users.id, row.userId));

    await revokeAllUserTokens(ctx.db, row.userId);
    await invalidateUserRoles(redis, row.userId);
}

export async function refreshTokenSession(
    ctx: Ctx,
    rawRefreshToken: string,
    deviceInfo?: DeviceInfo,
) {
    const hashedToken = hashToken(rawRefreshToken);

    const reuseDetected = await detectTokenReuse(ctx.db, hashedToken);
    if (reuseDetected) {
        ctx.logger?.warn({
            message: "Token reuse detected",
            event: "auth.refresh.reuse_detected",
        });
        throw problems.create("TOKEN_REUSE", {
            detail: "This refresh token has already been used. All sessions have been revoked.",
        });
    }

    const tokenRow = await validateRefreshToken(ctx.db, hashedToken);
    if (!tokenRow) {
        throw problems.create("UNAUTHORIZED", {
            detail: "Invalid or expired refresh token",
        });
    }

    const { row, rawToken } = await performTokenRotation(
        ctx.db,
        tokenRow,
        deviceInfo,
    );

    const [user] = await ctx.db
        .select({ email: users.email, role: users.role })
        .from(users)
        .where(eq(users.id, row.userId))
        .limit(1);

    const accessToken = await generateAccessToken(
        row.userId,
        user?.email ?? "",
    );
    const roles: string[] = user?.role ? [user.role] : [];
    await cacheUserRoles(redis, row.userId, roles);

    return {
        accessToken,
        refreshToken: rawToken,
        expiresIn: 900,
    };
}

export async function listSessions(
    ctx: Ctx,
    userId: string,
    deviceInfo?: DeviceInfo,
) {
    const sessions = await getUserActiveSessions(ctx.db, userId);

    return sessions.map((s) => ({
        ...s,
        current:
            s.device === deviceInfo?.deviceName &&
            s.ip === deviceInfo?.ipAddress,
    }));
}

export async function revokeSession(
    ctx: Ctx,
    sessionId: string,
    userId: string,
    deviceInfo?: DeviceInfo,
) {
    const sessions = await getUserActiveSessions(ctx.db, userId);
    const currentSession = sessions.find(
        (s) =>
            s.device === deviceInfo?.deviceName &&
            s.ip === deviceInfo?.ipAddress,
    );

    if (currentSession && sessionId === currentSession.id) {
        throw problems.create("FORBIDDEN", {
            detail: "Cannot revoke the current session",
        });
    }

    const revoked = await revokeSpecificToken(ctx.db, sessionId, userId);
    if (!revoked) {
        ctx.logger?.warn({
            message: "Session not found for revocation",
            event: "auth.session.not_found",
            sessionId,
            userId,
        });
        throw problems.create("NOT_FOUND", { detail: "Session not found" });
    }
}

export async function revokeOtherSessions(
    ctx: Ctx,
    userId: string,
    deviceInfo?: DeviceInfo,
) {
    const sessions = await getUserActiveSessions(ctx.db, userId);
    const currentSession = sessions.find(
        (s) =>
            s.device === deviceInfo?.deviceName &&
            s.ip === deviceInfo?.ipAddress,
    );

    for (const session of sessions) {
        if (!currentSession || session.id !== currentSession.id) {
            await revokeSpecificToken(ctx.db, session.id, userId);
        }
    }

    const [user] = await ctx.db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

    const accessToken = await generateAccessToken(userId, user?.email ?? "");
    const rawRefreshToken = generateRefreshToken();
    const hashedRefreshToken = hashToken(rawRefreshToken);
    const family = generateRefreshToken();

    await createRefreshTokenRow(
        ctx.db,
        userId,
        hashedRefreshToken,
        family,
        deviceInfo ?? {},
    );

    return {
        accessToken,
        refreshToken: rawRefreshToken,
        expiresIn: 900,
    };
}

export async function requestInvalidateSession(ctx: Ctx, email: string) {
    const [user] = await ctx.db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    if (!user) return;

    const invalidateToken = await generateVerificationToken(
        ctx.db,
        user.id,
        "session_invalidate",
        15,
    );

    await mailQueue.add("session-invalidate-email", {
        userId: user.id,
        email: user.email,
        name: user.name,
        token: invalidateToken,
    });
}

export async function executeInvalidateSession(ctx: Ctx, token: string) {
    const hashedToken = hashToken(token);
    const row = await validateAndConsumeToken(
        ctx.db,
        hashedToken,
        "session_invalidate",
    );

    if (!row) {
        ctx.logger?.warn({
            message: "Invalid invalidation token",
            event: "auth.invalidate.invalid_token",
        });
        throw problems.create("NOT_FOUND", {
            detail: "Invalid invalidation token",
        });
    }
    if (new Date() > row.expiresAt) {
        ctx.logger?.warn({
            message: "Invalidation link expired",
            event: "auth.invalidate.expired_token",
        });
        throw problems.create("NOT_FOUND", {
            detail: "Invalidation link has expired",
        });
    }

    await revokeAllUserTokens(ctx.db, row.userId);
}
