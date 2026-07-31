import { sign } from "hono/jwt";
import { eq, and, isNull, gt } from "drizzle-orm";
import { type DrizzleDb } from "../../db";
import { refreshTokens, verificationTokens, SessionResponse } from "./auth.schema";
import type * as v from "valibot";
import { env } from "../../lib/config/env";

type DeviceInfo = { deviceName?: string; ipAddress?: string; userAgent?: string; location?: string };
type SessionInfo = v.InferOutput<typeof SessionResponse>;

export async function generateAccessToken(userId: string, email: string) {
  return sign(
    {
      sub: userId,
      email: email,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60 * 15,
    },
    env.JWT_SECRET,
    "HS256",
  );
}

export function generateRefreshToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function hashToken(token: string): string {
  const hasher = new Bun.CryptoHasher("sha256");
  hasher.update(token);
  return hasher.digest("hex");
}

export async function createRefreshTokenRow(
  db: DrizzleDb,
  userId: string,
  tokenHash: string,
  family: string,
  deviceInfo: DeviceInfo = {},
) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const [row] = await db
    .insert(refreshTokens)
    .values({
      userId,
      tokenHash,
      family,
      deviceName: deviceInfo.deviceName ?? null,
      ipAddress: deviceInfo.ipAddress ?? null,
      userAgent: deviceInfo.userAgent ?? null,
      location: deviceInfo.location ?? null,
      expiresAt,
      lastUsedAt: new Date(),
    })
    .returning();
  return row;
}

export async function validateRefreshToken(
  db: DrizzleDb,
  tokenHash: string,
) {
  const [row] = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function findRefreshTokenByHash(
  db: DrizzleDb,
  tokenHash: string,
) {
  const [row] = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, tokenHash))
    .limit(1);
  return row ?? null;
}

export async function detectTokenReuse(
  db: DrizzleDb,
  tokenHash: string,
): Promise<boolean> {
  const token = await findRefreshTokenByHash(db, tokenHash);
  if (!token) return false;
  if (!token.revokedAt) return false;

  const activeInFamily = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.family, token.family),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, new Date()),
      ),
    );

  if (activeInFamily.length > 0) {
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(refreshTokens.family, token.family),
          isNull(refreshTokens.revokedAt),
        ),
      );
    return true;
  }

  return false;
}

export async function performTokenRotation(
  db: DrizzleDb,
  oldTokenRow: typeof refreshTokens.$inferSelect,
  deviceInfo: DeviceInfo = {},
) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.id, oldTokenRow.id));

  const rawToken = generateRefreshToken();
  const hashedToken = hashToken(rawToken);
  const newFamily = oldTokenRow.family;

  const newRow = await createRefreshTokenRow(
    db,
    oldTokenRow.userId,
    hashedToken,
    newFamily,
    deviceInfo,
  );

  return { row: newRow, rawToken };
}

export async function revokeAllUserTokens(db: DrizzleDb, userId: string) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(refreshTokens.userId, userId),
        isNull(refreshTokens.revokedAt),
      ),
    );
}

export async function revokeSpecificToken(db: DrizzleDb, tokenId: string, userId: string) {
  const [token] = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.id, tokenId),
        eq(refreshTokens.userId, userId),
        isNull(refreshTokens.revokedAt),
      ),
    )
    .limit(1);

  if (!token) return null;

  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.id, tokenId));

  return token;
}

export async function getUserActiveSessions(
  db: DrizzleDb,
  userId: string,
): Promise<SessionInfo[]> {
  const sessions = await db
    .select()
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.userId, userId),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, new Date()),
      ),
    )
    .orderBy(refreshTokens.lastUsedAt);

  return sessions.map((s) => ({
    id: s.id,
    device: s.deviceName,
    ip: s.ipAddress,
    location: s.location,
    current: false,
    lastActive: s.lastUsedAt?.toISOString() ?? null,
    createdAt: s.createdAt.toISOString(),
  }));
}

export async function generateVerificationToken(
  db: DrizzleDb,
  userId: string,
  type: string,
  ttlMinutes: number = 60,
) {
  const rawToken = generateRefreshToken();
  const hashedToken = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  await db.insert(verificationTokens).values({
    userId,
    tokenHash: hashedToken,
    type,
    expiresAt,
  });

  return rawToken;
}

export async function validateAndConsumeToken(
  db: DrizzleDb,
  tokenHash: string,
  type: string,
) {
  const [row] = await db
    .select()
    .from(verificationTokens)
    .where(
      and(
        eq(verificationTokens.tokenHash, tokenHash),
        eq(verificationTokens.type, type),
        isNull(verificationTokens.usedAt),
      ),
    )
    .limit(1);

  if (!row) return null;
  if (new Date() > row.expiresAt) return row;

  await db
    .update(verificationTokens)
    .set({ usedAt: new Date() })
    .where(eq(verificationTokens.id, row.id));

  return row;
}

export async function invalidatePendingTokens(
  db: DrizzleDb,
  userId: string,
  type: string,
) {
  await db
    .update(verificationTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(verificationTokens.userId, userId),
        eq(verificationTokens.type, type),
        isNull(verificationTokens.usedAt),
      ),
    );
}
