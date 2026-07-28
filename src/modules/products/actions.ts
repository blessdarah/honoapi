import { eq, count } from "drizzle-orm";
import { type DrizzleDb } from "../../db";
import {
  products,
  type CreateProductInput,
  type UpdateProductInput,
} from "./product.schema";
import { NotFoundError } from "../../lib/errors/app-error";
import {
  parsePaginationQuery,
  buildPaginatedResult,
} from "../../lib/pagination/types";
import type { Logger } from "../../lib/logger";

type Ctx = { db: DrizzleDb; logger?: Logger | null };

function log(ctx: Ctx, event: string, data: Record<string, unknown> = {}) {
  ctx.logger?.info({ message: event, event, ...data });
}

export async function createProduct(ctx: Ctx, input: CreateProductInput) {
  const [product] = await ctx.db
    .insert(products)
    .values({ ...input, price: input.price as any, stock: input.stock as any })
    .returning();

  if (!product) {
    ctx.logger?.error({
      message: "Failed to create product",
      event: "product.create_failed",
    });
    throw new Error("Failed to create product");
  }

  log(ctx, "product.created", { productId: product.id, name: product.name });
  return product;
}

export async function getProduct(ctx: Ctx, id: string) {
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
    throw new NotFoundError("Product", id);
  }

  return product;
}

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

export async function updateProduct(
  ctx: Ctx,
  id: string,
  input: UpdateProductInput,
) {
  const result = await ctx.db
    .update(products)
    .set({ ...input, price: (input as any).price, stock: (input as any).stock })
    .where(eq(products.id, id))
    .returning();

  if (!result.length) {
    ctx.logger?.warn({
      message: "Product not found for update",
      event: "product.not_found",
      productId: id,
    });
    throw new NotFoundError("Product", id);
  }

  log(ctx, "product.updated", { productId: id, changes: Object.keys(input) });
  return result[0];
}

export async function deleteProduct(ctx: Ctx, id: string) {
  const result = await ctx.db
    .delete(products)
    .where(eq(products.id, id))
    .returning();
  if (!result.length) {
    ctx.logger?.warn({
      message: "Product not found for delete",
      event: "product.not_found",
      productId: id,
    });
    throw new NotFoundError("Product", id);
  }
  log(ctx, "product.deleted", { productId: id });
  return result[0];
}
