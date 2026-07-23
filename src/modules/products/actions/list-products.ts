import { db } from "../../../db";

export async function listProducts() {
  return await db.query.products.findMany();
}
