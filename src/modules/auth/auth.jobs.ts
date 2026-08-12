import { Worker } from "bullmq";
import { sendMail } from "../../lib/mail/mailer";
import { createRedisConnection } from "../../lib/queue/redis";
import { registerWorker } from "../../lib/queue/registry";

export interface WelcomeEmailData {
    userId: string;
    email: string;
    name: string;
}

export interface VerificationEmailData {
    userId: string;
    email: string;
    name: string;
    token: string;
}

export interface PasswordResetEmailData {
    userId: string;
    email: string;
    name: string;
    token: string;
}

export interface SessionInvalidateEmailData {
    userId: string;
    email: string;
    name: string;
    token: string;
}

export interface LoginNotificationData {
    userId: string;
    email: string;
    name: string;
    deviceName?: string;
    ipAddress?: string;
    location?: string;
    token: string;
}

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

export function registerWelcomeEmailWorker(): Worker<WelcomeEmailData> {
    const worker = new Worker<WelcomeEmailData>(
        "mail",
        async (job) => {
            if (job.name === "welcome-email") {
                const { email, name } = job.data;
                await sendMail(
                    email,
                    `Welcome, ${name}!`,
                    `<h1>Welcome, ${name}!</h1><p>Thanks for joining us.</p>`,
                );
            }
        },
        { connection: createRedisConnection(), concurrency: 5 },
    );
    return worker;
}

export function registerVerificationEmailWorker(): Worker<VerificationEmailData> {
    const worker = new Worker<VerificationEmailData>(
        "mail",
        async (job) => {
            if (job.name === "verification-email") {
                const { email, name, token } = job.data;
                const verifyLink = `${FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`;
                await sendMail(
                    email,
                    "Verify your email address",
                    `<h1>Welcome, ${name}!</h1><p>Please verify your email by clicking the link below:</p><p><a href="${verifyLink}">Verify Email</a></p><p>This link expires in 24 hours.</p>`,
                );
            }
        },
        { connection: createRedisConnection(), concurrency: 5 },
    );
    return worker;
}

export function registerPasswordResetEmailWorker(): Worker<PasswordResetEmailData> {
    const worker = new Worker<PasswordResetEmailData>(
        "mail",
        async (job) => {
            if (job.name === "password-reset-email") {
                const { email, name, token } = job.data;
                const resetLink = `${FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;
                await sendMail(
                    email,
                    "Reset your password",
                    `<h1>Password Reset</h1><p>Hi ${name}, click the link below to reset your password:</p><p><a href="${resetLink}">Reset Password</a></p><p>This link expires in 1 hour.</p>`,
                );
            }
        },
        { connection: createRedisConnection(), concurrency: 5 },
    );
    return worker;
}

export function registerSessionInvalidateEmailWorker(): Worker<SessionInvalidateEmailData> {
    const worker = new Worker<SessionInvalidateEmailData>(
        "mail",
        async (job) => {
            if (job.name === "session-invalidate-email") {
                const { email, name, token } = job.data;
                const invalidateLink = `${FRONTEND_URL}/invalidate-sessions?token=${encodeURIComponent(token)}`;
                await sendMail(
                    email,
                    "Session invalidation request",
                    `<h1>Session Invalidation</h1><p>Hi ${name}, click the link below to invalidate all your active sessions:</p><p><a href="${invalidateLink}">Invalidate All Sessions</a></p><p>This link expires in 15 minutes.</p>`,
                );
            }
        },
        { connection: createRedisConnection(), concurrency: 5 },
    );
    return worker;
}

export function registerLoginNotificationEmailWorker(): Worker<LoginNotificationData> {
    const worker = new Worker<LoginNotificationData>(
        "mail",
        async (job) => {
            if (job.name === "login-notification") {
                const { email, name, deviceName, ipAddress, location, token } =
                    job.data;
                const invalidateLink = `${FRONTEND_URL}/invalidate-sessions?token=${encodeURIComponent(token)}`;
                const device = deviceName || "Unknown device";
                const ip = ipAddress || "Unknown IP";
                const loc = location || "Unknown location";
                await sendMail(
                    email,
                    "New sign-in detected",
                    `<h1>New Sign-In</h1><p>Hi ${name}, a new sign-in was detected on your account:</p><ul><li>Device: ${device}</li><li>IP: ${ip}</li><li>Location: ${loc}</li></ul><p>If this wasn't you, click the link below to invalidate all sessions:</p><p><a href="${invalidateLink}">This wasn't me</a></p>`,
                );
            }
        },
        { connection: createRedisConnection(), concurrency: 5 },
    );
    return worker;
}

registerWorker(registerWelcomeEmailWorker);
registerWorker(registerVerificationEmailWorker);
registerWorker(registerPasswordResetEmailWorker);
registerWorker(registerSessionInvalidateEmailWorker);
registerWorker(registerLoginNotificationEmailWorker);
