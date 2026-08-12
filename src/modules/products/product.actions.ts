import { eq, count } from "drizzle-orm";
import { type DrizzleDb } from "../../db";
import {
    products,
    type CreateProductInput,
    type UpdateProductInput,
} from "./product.schema";
import { problems } from "../../lib/errors/problems";
import {
    parseListQuery,
    buildPaginatedResult,
    applyFilters,
    applySort,
    FilterAllowlist,
} from "../../lib/pagination/types";
import type { Logger } from "../../lib/logger";

type Ctx = { db: DrizzleDb; logger?: Logger | null };

const PRODUCT_FILTER_ALLOWLIST: FilterAllowlist = {
    name: { column: products.name, allowedOperators: ["eq", "like", "ilike"] },
    price: {
        column: products.price,
        allowedOperators: ["eq", "neq", "gt", "gte", "lt", "lte"],
    },
    stock: {
        column: products.stock,
        allowedOperators: ["eq", "neq", "gt", "gte", "lt", "lte"],
    },
    isPublic: { column: products.isPublic, allowedOperators: ["eq", "neq"] },
    createdAt: {
        column: products.createdAt,
        allowedOperators: ["eq", "gt", "gte", "lt", "lte"],
    },
};

/**
 * List products
 * @param query - query params
 * @returns paginated products
 */
export async function listProducts(
    ctx: Ctx,
    query: Record<string, string | string[] | undefined>,
) {
    const { pagination, filters, sort } = parseListQuery(query);

    let baseQuery = ctx.db.select().from(products);

    // Apply filters
    baseQuery = applyFilters(baseQuery, filters, PRODUCT_FILTER_ALLOWLIST);

    // Apply sort
    baseQuery = applySort(baseQuery, sort, PRODUCT_FILTER_ALLOWLIST);

    // Get total count (with filters applied)
    const countQuery = ctx.db.select({ count: count() }).from(products);
    const filteredCountQuery = applyFilters(
        countQuery,
        filters,
        PRODUCT_FILTER_ALLOWLIST,
    );
    const [totalRow] = await filteredCountQuery;
    const total = Number(totalRow?.count ?? 0);

    // Apply pagination and execute
    const data = await baseQuery
        .limit(pagination.limit)
        .offset(pagination.offset);

    return buildPaginatedResult(data, total, pagination);
}

export async function createProduct(ctx: Ctx, input: CreateProductInput) {
    const [product] = await ctx.db
        .insert(products)
        .values({
            ...input,
            price: input?.price?.toString(),
            stock: input?.stock?.toString(),
        })
        .returning();

    if (!product) {
        ctx.logger?.error({
            message: "Failed to create product",
            event: "product.create_failed",
        });
        throw new Error("Failed to create product");
    }

    ctx.logger?.info({
        message: "Product created",
        event: "product.created",
        payload: product,
    });
    return product;
}

/**
 * Get product by id
 * @param id - product id
 * @returns product
 */
export async function showProduct(ctx: Ctx, id: string) {
    const [product] = await ctx.db
        .select()
        .from(products)
        .where(eq(products.id, id))
        .limit(1);

    if (!product) {
        ctx.logger?.warn({
            message: "Product not found",
            event: "product.not_found",
            productId: id,
        });
        throw problems.create("NOT_FOUND", {
            detail: `Product not found: ${id}`,
        });
    }

    return product;
}

export async function updateProduct(
    ctx: Ctx,
    id: string,
    input: UpdateProductInput,
) {
    const [product] = await ctx.db
        .update(products)
        .set({
            ...input,
            price: (input as any).price,
            stock: (input as any).stock,
        })
        .where(eq(products.id, id))
        .returning();

    if (!product) {
        ctx.logger?.warn({
            message: "Product not found for update",
            event: "product.not_found",
            productId: id,
        });
        throw problems.create("NOT_FOUND", {
            detail: `Product not found: ${id}`,
        });
    }

    ctx.logger?.info({
        message: "Product updated",
        event: "product.updated",
        productId: id,
        changes: input,
    });
    return product;
}

export async function deleteProduct(ctx: Ctx, id: string) {
    const [product] = await ctx.db
        .delete(products)
        .where(eq(products.id, id))
        .returning();

    if (!product) {
        ctx.logger?.warn({
            message: "Product not found for delete",
            event: "product.not_found",
            productId: id,
        });
        throw problems.create("NOT_FOUND", {
            detail: `Product not found: ${id}`,
        });
    }
    ctx.logger?.info({
        message: "Product deleted",
        event: "product.deleted",
        productId: id,
    });
    return null;
}
