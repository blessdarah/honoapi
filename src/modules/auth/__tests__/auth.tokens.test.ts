import { describe, it, expect, beforeEach } from "bun:test";
import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
} from "../auth.tokens";
import { verify } from "hono/jwt";
import { env } from "../../../lib/config/env";

describe("auth.tokens", () => {
  describe("generateRefreshToken", () => {
    it("generates a 64-character hex string (32 bytes)", () => {
      const token = generateRefreshToken();
      expect(token.length).toBe(64);
      expect(/^[0-9a-f]+$/.test(token)).toBe(true);
    });

    it("generates unique tokens each time", () => {
      const t1 = generateRefreshToken();
      const t2 = generateRefreshToken();
      expect(t1).not.toBe(t2);
    });
  });

  describe("hashToken", () => {
    it("produces a consistent hash for the same input", () => {
      const input = "test-token";
      const h1 = hashToken(input);
      const h2 = hashToken(input);
      expect(h1).toBe(h2);
    });

    it("produces different hashes for different inputs", () => {
      const h1 = hashToken("token-a");
      const h2 = hashToken("token-b");
      expect(h1).not.toBe(h2);
    });

    it("produces a 64-character hex string (SHA-256)", () => {
      const hash = hashToken("test");
      expect(hash.length).toBe(64);
      expect(/^[0-9a-f]+$/.test(hash)).toBe(true);
    });
  });

  describe("generateAccessToken", () => {
    it("signs a JWT with identity-only payload", async () => {
      const token = await generateAccessToken("user-123", "test@example.com");
      const payload = await verify(token, env.JWT_SECRET, "HS256") as Record<string, unknown>;
      expect(payload.sub).toBe("user-123");
      expect(payload.email).toBe("test@example.com");
      expect(payload.role).toBeUndefined();
      expect(payload.iat).toBeGreaterThan(0);
      expect(payload.exp).toBeGreaterThan(payload.iat as number);
    });

    it("sets expiry to approximately 15 minutes", async () => {
      const token = await generateAccessToken("user-1", "a@b.com");
      const payload = await verify(token, env.JWT_SECRET, "HS256") as Record<string, unknown>;
      const diff = (payload.exp as number) - (payload.iat as number);
      expect(diff).toBe(900);
    });

    it("does not include role claim", async () => {
      const token = await generateAccessToken("user-1", "a@b.com");
      const payload = await verify(token, env.JWT_SECRET, "HS256") as Record<string, unknown>;
      expect(Object.keys(payload)).not.toContain("role");
    });
  });
});
