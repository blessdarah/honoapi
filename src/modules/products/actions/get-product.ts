import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { products } from "../product.schema";
import { HTTPException } from "hono/http-exception";

export async function getProduct(id: string) {
  const product = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  if (!product) {
    throw new HTTPException(404, { message: "Product not found" });
  }
  return product;
}
