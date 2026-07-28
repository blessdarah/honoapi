import { eq, count } from "drizzle-orm";
import { type DrizzleDb } from "../../db";
import {
  products,
  type CreateProductInput,
  type UpdateProductInput,
} from "./product.schema";
import { problems } from "../../lib/errors/problems";
import {
  parsePaginationQuery,
  buildPaginatedResult,
} from "../../lib/pagination/types";
import type { Logger } from "../../lib/logger";

type Ctx = { db: DrizzleDb; logger?: Logger | null };

/**
 * List products
 * @param query - query params
 * @returns paginated products
 */
export async function listProducts(
  ctx: Ctx,
  query: Record<string, string | undefined>,
) {
  const pagination = parsePaginationQuery(query);
  const [totalRow] = await ctx.db.select({ count: count() }).from(products);
  const total = Number(totalRow.count);
  const data = await ctx.db
    .select()
    .from(products)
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
    throw problems.create("NOT_FOUND", { detail: `Product not found: ${id}` });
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
    throw problems.create("NOT_FOUND", { detail: `Product not found: ${id}` });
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
    throw problems.create("NOT_FOUND", { detail: `Product not found: ${id}` });
  }
  ctx.logger?.info({
    message: "Product deleted",
    event: "product.deleted",
    productId: id,
  });
  return null;
}
