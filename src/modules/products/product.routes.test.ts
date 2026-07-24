import { describe, it, expect, beforeEach } from "bun:test";
import { Hono } from "hono";
import product from "./product.routes";
import { resetTestDb } from "../../test/db";

describe("Product Routes", () => {
  const app = new Hono().basePath("/api");
  app.route("/v1/products", product);

  beforeEach(async () => {
    await resetTestDb();
  });

  describe("GET /", () => {
    it("returns 200 with empty array", async () => {
      const res = await app.request("/api/v1/products");

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toEqual([]);
    });
  });

  describe("POST /", () => {
    it("returns 200 with created product", async () => {
      const res = await app.request("/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test Product",
          price: 29.99,
          stock: 10,
        }),
      });

      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.name).toBe("Test Product");
      expect(data.id).toBeDefined();
    });
  });

  describe("GET /:id", () => {
    it("returns 200 with product", async () => {
      const createRes = await app.request("/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test Product",
          price: 29.99,
          stock: 10,
        }),
      });
      const created = await createRes.json();

      const res = await app.request(`/api/v1/products/${created.id}`);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data[0].name).toBe("Test Product");
    });
  });

  describe("DELETE /:id", () => {
    it("returns 201 on successful deletion", async () => {
      const createRes = await app.request("/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test Product",
          price: 29.99,
          stock: 10,
        }),
      });
      const created = await createRes.json();

      const res = await app.request(`/api/v1/products/${created.id}`, {
        method: "DELETE",
      });

      expect(res.status).toBe(201);
    });
  });
});
