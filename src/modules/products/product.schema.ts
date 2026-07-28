import * as v from "valibot";
import {
  pgTable,
  uuid,
  varchar,
  numeric,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  price: numeric("price").notNull(),
  stock: numeric("stock").default("0"),
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const ProductSchema = v.object({
  name: v.pipe(
    v.string(),
    v.nonEmpty("Name is required"),
    v.minLength(3, "Name must be at least 3 characters long"),
  ),
  price: v.pipe(
    v.number("Price is required"),
    v.gtValue(0, "Price must be greater than 0"),
  ),
  stock: v.pipe(
    v.optional(v.number(), 0),
    v.minValue(0, "Stock cannot be negative"),
  ),
  isPublic: v.optional(v.boolean(), false),
});

export const UpdateProductSchema = v.partial(ProductSchema);

export type CreateProductInput = v.InferInput<typeof ProductSchema>;
export type UpdateProductInput = Partial<CreateProductInput>;
