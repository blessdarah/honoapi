import { Hono } from "hono";
import {
    SignupSchema,
    LoginSchema,
    LoginResponse,
    RefreshResponse,
    SessionsListResponse,
    ChangePasswordSchema,
    ForgotPasswordSchema,
    ResetPasswordSchema,
    VerifyEmailSchema,
    ResendVerificationSchema,
    RefreshTokenSchema,
    InvalidateSessionsSchema,
} from "./auth.schema";
import { validate } from "../../lib/validation/validator";
import {
    registerUser,
    loginUser,
    getProfile,
    changePassword,
    verifyEmail,
    resendVerification,
    forgotPassword,
    resetPassword,
    refreshTokenSession,
    listSessions,
    revokeSession,
    revokeOtherSessions,
    requestInvalidateSession,
    executeInvalidateSession,
} from "./auth.actions";
import { ok, created } from "../../lib/response";
import { describeRoute, resolver } from "hono-openapi";
import { rateLimiter } from "../../middleware/rate-limit";
import { extractDeviceInfo } from "../../lib/device";

const auth = new Hono();

auth.post(
    "/register",
    describeRoute({
        tags: ["Auth"],
        summary: "Register a new user",
        operationId: "registerUser",
        responses: {
            201: { description: "User registered successfully" },
            409: { description: "Account already exists" },
            422: { description: "Validation error" },
        },
    }),
    // rateLimiter(3, 60 * 60), // 3 requests per hour
    validate(SignupSchema),
    async (c) => {
        const input = c.req.valid("json");
        await registerUser({ db: c.get("db"), logger: c.get("logger") }, input);
        return created(c, {
            message:
                "Registration successful. Please check your email to verify your account.",
        });
    },
);

auth.post(
    "/login",
    describeRoute({
        tags: ["Auth"],
        summary: "Login with email and password",
        operationId: "loginUser",
        responses: {
            200: {
                description: "Login successful",
                content: {
                    "application/json": { schema: resolver(LoginResponse) },
                },
            },
            401: { description: "Invalid email or password" },
            403: { description: "Email not verified" },
            422: { description: "Validation error" },
            423: { description: "Account locked" },
        },
    }),
    // rateLimiter(5, 60),
    validate(LoginSchema),
    async (c) => {
        const input = c.req.valid("json");
        const deviceInfo = extractDeviceInfo(c);
        const { accessToken, refreshToken, user } = await loginUser(
            { db: c.get("db"), logger: c.get("logger") },
            input,
            deviceInfo,
        );
        const { password: _, ...rest } = user;
        return ok(c, { accessToken, refreshToken, expiresIn: 900, user: rest });
    },
);

auth.post(
    "/refresh",
    describeRoute({
        tags: ["Auth"],
        summary: "Refresh access token",
        operationId: "refreshToken",
        responses: {
            200: {
                description: "Tokens refreshed",
                content: {
                    "application/json": { schema: resolver(RefreshResponse) },
                },
            },
            401: { description: "Invalid or reused refresh token" },
            422: { description: "Validation error" },
        },
    }),
    rateLimiter(20, 60),
    validate(RefreshTokenSchema),
    async (c) => {
        const { refreshToken } = c.req.valid("json");
        const deviceInfo = extractDeviceInfo(c);
        const result = await refreshTokenSession(
            { db: c.get("db"), logger: c.get("logger") },
            refreshToken,
            deviceInfo,
        );
        return ok(c, result);
    },
);

auth.get(
    "/profile",
    describeRoute({
        tags: ["Auth"],
        summary: "Get current user profile",
        operationId: "getProfile",
        responses: {
            200: { description: "User profile" },
            401: { description: "Unauthorized" },
        },
    }),
    async (c) => {
        const currentUser = c.get("user");
        const profile = await getProfile(
            { db: c.get("db"), logger: c.get("logger") },
            currentUser.email,
        );
        const { password: _, ...rest } = profile;
        return ok(c, rest);
    },
);

auth.post(
    "/verify-email",
    describeRoute({
        tags: ["Auth"],
        summary: "Verify email address",
        operationId: "verifyEmail",
        responses: {
            200: { description: "Email verified" },
            400: { description: "Invalid token" },
            410: { description: "Token expired" },
            422: { description: "Validation error" },
        },
    }),
    rateLimiter(10, 60),
    validate(VerifyEmailSchema),
    async (c) => {
        const { token } = c.req.valid("json");
        await verifyEmail({ db: c.get("db"), logger: c.get("logger") }, token);
        return ok(c, { message: "Email verified successfully" });
    },
);

auth.post(
    "/resend-verification",
    describeRoute({
        tags: ["Auth"],
        summary: "Resend verification email",
        operationId: "resendVerification",
        responses: {
            200: { description: "Verification email sent" },
            422: { description: "Validation error" },
        },
    }),
    rateLimiter(2, 60),
    validate(ResendVerificationSchema),
    async (c) => {
        const { email } = c.req.valid("json");
        await resendVerification(
            { db: c.get("db"), logger: c.get("logger") },
            email,
        );
        return ok(c, {
            message:
                "If that email exists, a verification email has been sent.",
        });
    },
);

auth.post(
    "/forgot-password",
    describeRoute({
        tags: ["Auth"],
        summary: "Request password reset",
        operationId: "forgotPassword",
        responses: {
            200: { description: "Password reset email sent" },
            422: { description: "Validation error" },
        },
    }),
    rateLimiter(3, 60 * 60),
    validate(ForgotPasswordSchema),
    async (c) => {
        const { email } = c.req.valid("json");
        await forgotPassword(
            { db: c.get("db"), logger: c.get("logger") },
            email,
        );
        return ok(c, {
            message:
                "If that email exists, a password reset link has been sent.",
        });
    },
);

auth.post(
    "/reset-password",
    describeRoute({
        tags: ["Auth"],
        summary: "Reset password with token",
        operationId: "resetPassword",
        responses: {
            200: { description: "Password reset successful" },
            400: { description: "Invalid token" },
            410: { description: "Token expired" },
            422: { description: "Validation error" },
        },
    }),
    rateLimiter(5, 60),
    validate(ResetPasswordSchema),
    async (c) => {
        const { token, newPassword } = c.req.valid("json");
        await resetPassword(
            { db: c.get("db"), logger: c.get("logger") },
            token,
            newPassword,
        );
        return ok(c, {
            message:
                "Password has been reset successfully. Please log in again.",
        });
    },
);

auth.post(
    "/change-password",
    describeRoute({
        tags: ["Auth"],
        summary: "Change password",
        operationId: "changePassword",
        responses: {
            200: {
                description: "Password changed",
                content: {
                    "application/json": { schema: resolver(RefreshResponse) },
                },
            },
            401: { description: "Invalid current password" },
            422: { description: "Validation error" },
        },
    }),
    validate(ChangePasswordSchema),
    async (c) => {
        const { currentPassword, newPassword } = c.req.valid("json");
        const currentUser = c.get("user");
        const deviceInfo = extractDeviceInfo(c);
        const result = await changePassword(
            { db: c.get("db"), logger: c.get("logger") },
            currentUser.sub,
            currentPassword,
            newPassword,
            deviceInfo,
        );
        return ok(c, result);
    },
);

auth.get(
    "/sessions",
    describeRoute({
        tags: ["Auth"],
        summary: "List active sessions",
        operationId: "listSessions",
        responses: {
            200: {
                description: "Active sessions",
                content: {
                    "application/json": {
                        schema: resolver(SessionsListResponse),
                    },
                },
            },
            401: { description: "Unauthorized" },
        },
    }),
    async (c) => {
        const currentUser = c.get("user");
        const deviceInfo = extractDeviceInfo(c);
        const sessions = await listSessions(
            { db: c.get("db"), logger: c.get("logger") },
            currentUser.sub,
            deviceInfo,
        );
        return ok(c, { sessions });
    },
);

auth.delete(
    "/sessions",
    describeRoute({
        tags: ["Auth"],
        summary: "Revoke all other sessions",
        operationId: "revokeAllSessions",
        responses: {
            200: {
                description: "Sessions revoked",
                content: {
                    "application/json": { schema: resolver(RefreshResponse) },
                },
            },
            401: { description: "Unauthorized" },
        },
    }),
    async (c) => {
        const currentUser = c.get("user");
        const deviceInfo = extractDeviceInfo(c);
        const result = await revokeOtherSessions(
            { db: c.get("db"), logger: c.get("logger") },
            currentUser.sub,
            deviceInfo,
        );
        return ok(c, result);
    },
);

auth.delete(
    "/sessions/:id",
    describeRoute({
        tags: ["Auth"],
        summary: "Revoke a specific session",
        operationId: "revokeSession",
        responses: {
            204: { description: "Session revoked" },
            400: { description: "Cannot revoke current session" },
            401: { description: "Unauthorized" },
            404: { description: "Session not found" },
        },
    }),
    async (c) => {
        const sessionId = c.req.param("id");
        const currentUser = c.get("user");
        const deviceInfo = extractDeviceInfo(c);
        await revokeSession(
            { db: c.get("db"), logger: c.get("logger") },
            sessionId,
            currentUser.sub,
            deviceInfo,
        );
        return new Response(null, { status: 204 });
    },
);

auth.post(
    "/request-invalidate",
    describeRoute({
        tags: ["Auth"],
        summary: "Request session invalidation email",
        operationId: "requestInvalidate",
        responses: {
            200: { description: "Invalidation email sent" },
            422: { description: "Validation error" },
        },
    }),
    rateLimiter(3, 60 * 60),
    validate(ForgotPasswordSchema),
    async (c) => {
        const { email } = c.req.valid("json");
        await requestInvalidateSession(
            { db: c.get("db"), logger: c.get("logger") },
            email,
        );
        return ok(c, {
            message:
                "If that email exists, a session invalidation link has been sent.",
        });
    },
);

auth.post(
    "/invalidate-sessions",
    describeRoute({
        tags: ["Auth"],
        summary: "Invalidate all sessions via email token",
        operationId: "invalidateSessions",
        responses: {
            200: { description: "Sessions invalidated" },
            400: { description: "Invalid token" },
            410: { description: "Token expired" },
            422: { description: "Validation error" },
        },
    }),
    rateLimiter(5, 60),
    validate(InvalidateSessionsSchema),
    async (c) => {
        const { token } = c.req.valid("json");
        await executeInvalidateSession(
            { db: c.get("db"), logger: c.get("logger") },
            token,
        );
        return ok(c, { message: "All sessions have been invalidated." });
    },
);

export default auth;
