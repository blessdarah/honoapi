import { Hono } from "hono";
import { listProducts } from "./actions/list-products";
import { createProduct } from "./actions/create-product";
import { getProduct } from "./actions/get-product";
import { updateProduct } from "./actions/update-product";
import { deleteProduct } from "./actions/delete-product";
import { ProductSchema, UpdateProductSchema } from "./product.schema";
import { validate } from "../../common/error-validator";

const product = new Hono();

// list products
product.get("/", async (c) => {
  const products = await listProducts();
  return c.json(products);
});

// create product
product.post("/", validate(ProductSchema), async (c) => {
  const product = c.req.valid("json");
  const res = await createProduct(product);
  return c.json(res, 201);
});

// get product
product.get("/:id", async (c) => {
  const product = await getProduct(c.req.param("id"));
  return c.json(product);
});

// update product
product.put("/:id", validate(UpdateProductSchema), async (c) => {
  const product = c.req.valid("json");
  const res = await updateProduct(c.req.param("id"), product);
  return c.json(res);
});

// delete product
product.delete("/:id", async (c) => {
  await deleteProduct(c.req.param("id"));
  return c.json({ message: "Product deleted successfully" }, 201);
});

export default product;
