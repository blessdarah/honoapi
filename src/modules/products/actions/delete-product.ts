import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { products } from "../product.schema";

export async function deleteProduct(id: string) {
  return await db.delete(products).where(eq(products.id, id));
}
