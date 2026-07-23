import { products, UpdateProductInput } from "../product.schema";
import { db } from "../../../db";
import { eq } from "drizzle-orm";

export async function updateProduct(id: string, product: UpdateProductInput) {
  const [res] = await db
    .update(products)
    .set({
      ...product,
      price: product?.price?.toString(),
      stock: product?.stock?.toString(),
    })
    .where(eq(products.id, id))
    .returning();

  return res;
}
