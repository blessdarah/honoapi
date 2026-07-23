import { CreateProductInput } from "../product.schema";
import { db } from "../../../db";
import { products } from "../product.schema";
import { HTTPException } from "hono/http-exception";

export async function createProduct(input: CreateProductInput) {
  const [product] = await db
    .insert(products)
    .values({
      ...input,
      price: input?.price?.toString(),
      stock: input?.stock?.toString(),
    })
    .returning();
  if (!product) {
    throw new HTTPException(500, { message: "Failed to create product" });
  }
  return product;
}
