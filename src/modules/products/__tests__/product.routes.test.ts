import { describe, it, expect, beforeEach } from "bun:test";
import { createTestApp } from "../../../test/app";
import { resetTestDb } from "../../../test/db";
import { signAccessToken, authHeaders } from "../../../test/auth";
import { registerUser } from "../../auth/auth.actions";
import { db as testDb } from "../../../db";

async function seedAdmin() {
    const user = await registerUser(
        { db: testDb, logger: null },
        {
            email: "admin@test.com",
            name: "Admin",
            password: "password12345678",
        },
    );
    return { user, token: await signAccessToken(user.id, user.email) };
}

describe("Product Routes", () => {
    beforeEach(async () => {
        await resetTestDb();
    });

    it("GET / returns paginated products", async () => {
        const { app } = createTestApp();
        const { token } = await seedAdmin();
        const res = await app.request("/api/v1/products", {
            headers: authHeaders(token),
        });
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.items).toEqual([]);
        expect(body.meta.total).toBe(0);
    });

    it("POST / creates product", async () => {
        const { app } = createTestApp();
        const { token } = await seedAdmin();
        const res = await app.request("/api/v1/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...authHeaders(token),
            },
            body: JSON.stringify({
                name: "Test Product",
                price: 29.99,
                stock: 10,
            }),
        });

        expect(res.status).toBe(201);
        const body = await res.json();
        expect(body.name).toBe("Test Product");
    });

    it("GET /:id returns product", async () => {
        const { app } = createTestApp();
        const { token } = await seedAdmin();
        const createRes = await app.request("/api/v1/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...authHeaders(token),
            },
            body: JSON.stringify({ name: "Test Product", price: 29.99 }),
        });
        const created = await createRes.json();

        const res = await app.request(`/api/v1/products/${created.id}`, {
            headers: authHeaders(token),
        });
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.name).toBe("Test Product");
        expect(body.price).toBe(29.99);
    });

    it("GET /:id returns 404 for missing product", async () => {
        const { app } = createTestApp();
        const { token } = await seedAdmin();
        const res = await app.request(
            `/api/v1/products/${crypto.randomUUID()}`,
            { headers: authHeaders(token) },
        );
        expect(res.status).toBe(404);
        const body = await res.json();
        expect(body.status).toBe(404);
        expect(body.code).toBe("not-found");
    });

    it("PUT /:id updates product", async () => {
        const { app } = createTestApp();
        const { token } = await seedAdmin();
        const createRes = await app.request("/api/v1/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...authHeaders(token),
            },
            body: JSON.stringify({ name: "Old Name", price: 29.99 }),
        });
        const created = await createRes.json();

        const res = await app.request(`/api/v1/products/${created.id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                ...authHeaders(token),
            },
            body: JSON.stringify({ name: "New Name" }),
        });

        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.name).toBe("New Name");
    });

    it("DELETE /:id deletes product (admin only)", async () => {
        const { app } = createTestApp();
        const { token } = await seedAdmin();
        const createRes = await app.request("/api/v1/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...authHeaders(token),
            },
            body: JSON.stringify({ name: "To Delete", price: 5 }),
        });
        const created = await createRes.json();

        const res = await app.request(`/api/v1/products/${created.id}`, {
            method: "DELETE",
            headers: authHeaders(token),
        });
        expect(res.status).toBe(204);
    });
});
