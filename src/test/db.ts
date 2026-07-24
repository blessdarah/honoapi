import { db } from "../db"
import { users } from "../modules/users/users.schema"
import { products } from "../modules/products/product.schema"

export async function resetTestDb() {
  await db.delete(products)
  await db.delete(users)
}
