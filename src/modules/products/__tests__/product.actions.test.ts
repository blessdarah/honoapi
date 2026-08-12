import { describe, it, expect, beforeEach } from "bun:test";
import {
    createProduct,
    showProduct,
    listProducts,
    updateProduct,
    deleteProduct,
} from "../product.actions";
import { resetTestDb } from "../../../test/db";
import { db as testDb } from "../../../db";

const ctx = { db: testDb, logger: null };

describe("product actions", () => {
    beforeEach(async () => {
        await resetTestDb();
    });

    it("creates a product with valid input", async () => {
        const product = await createProduct(ctx, {
            name: "Test Product",
            price: 29.99 as any,
            stock: 10 as any,
            isPublic: true,
        });

        expect(product.name).toBe("Test Product");
        expect(product.price).toBe("29.99");
        expect(product.stock).toBe("10");
        expect(product.isPublic).toBe(true);
        expect(product.id).toBeDefined();
    });

    it("creates a product with default values", async () => {
        const product = await createProduct(ctx, {
            name: "Test Product",
            price: 19.99 as any,
        });
        expect(product.stock).toBe("0");
        expect(product.isPublic).toBe(false);
    });

    it("returns a product when it exists", async () => {
        const created = await createProduct(ctx, {
            name: "Test Product",
            price: 29.99 as any,
        });
        const product = await showProduct(ctx, created.id);
        expect(product.id).toBe(created.id);
    });

    it("throws for non-existent product", async () => {
        const error = await showProduct(ctx, crypto.randomUUID()).catch(
            (e) => e,
        );
        expect(error.problemDetails.status).toBe(404);
        expect(error.problemDetails.extensions.code).toBe("not-found");
    });

    it("returns paginated list of products", async () => {
        await createProduct(ctx, { name: "Product 1", price: 10 as any });
        await createProduct(ctx, { name: "Product 2", price: 20 as any });

        const result = await listProducts(ctx, {});
        expect(result.data).toHaveLength(2);
        expect(result.meta.total).toBe(2);
    });

    it("returns empty list when no products exist", async () => {
        const result = await listProducts(ctx, {});
        expect(result.data).toEqual([]);
        expect(result.meta.total).toBe(0);
    });

    it("updates a product", async () => {
        const created = await createProduct(ctx, {
            name: "Old Name",
            price: 10 as any,
        });
        const updated = await updateProduct(ctx, created.id, {
            name: "New Name",
        } as any);
        expect(updated.name).toBe("New Name");
    });

    it("throws when updating non-existent product", async () => {
        const error = await updateProduct(ctx, crypto.randomUUID(), {
            name: "X",
        } as any).catch((e) => e);
        expect(error.problemDetails.status).toBe(404);
    });

    it("deletes a product", async () => {
        const created = await createProduct(ctx, {
            name: "To Delete",
            price: 5 as any,
        });
        await deleteProduct(ctx, created.id);

        const list = await listProducts(ctx, {});
        expect(list.data).toHaveLength(0);
    });

    it("throws when deleting non-existent product", async () => {
        const error = await deleteProduct(ctx, crypto.randomUUID()).catch(
            (e) => e,
        );
        expect(error.problemDetails.status).toBe(404);
    });
});
