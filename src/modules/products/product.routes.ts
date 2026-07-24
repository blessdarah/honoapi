import { Hono } from "hono";
import { listProducts } from "./actions/list-products";
import { createProduct } from "./actions/create-product";
import { getProduct } from "./actions/get-product";
import { updateProduct } from "./actions/update-product";
import { deleteProduct } from "./actions/delete-product";
import { ProductSchema, UpdateProductSchema } from "./product.schema";
import { validate } from "../../common/error-validator";
import { logger as rootLogger } from "../../common/logger";

const product = new Hono();

// list products
product.get("/", async (c) => {
  const products = await listProducts();

  const log = c.get("logger") || rootLogger;
  log.info({
    message: "Products listed",
    event: "product.listed",
    count: products.length,
  });

  return c.json(products);
});

// create product
product.post("/", validate(ProductSchema), async (c) => {
  const productData = c.req.valid("json");
  const res = await createProduct(productData);

  const log = c.get("logger") || rootLogger;
  log.info({
    message: "Product created",
    event: "product.created",
    payload: productData,
  });

  return c.json(res, 201);
});

// get product
product.get("/:id", async (c) => {
  const id = c.req.param("id");
  const product = await getProduct(id);

  const log = c.get("logger") || rootLogger;
  log.debug({
    message: "Product fetched",
    event: "product.fetched",
    productId: id,
  });

  return c.json(product);
});

// update product
product.put("/:id", validate(UpdateProductSchema), async (c) => {
  const id = c.req.param("id");
  const productData = c.req.valid("json");
  const res = await updateProduct(id, productData);

  const log = c.get("logger") || rootLogger;
  log.info({
    message: "Product updated",
    event: "product.updated",
    productId: id,
    changes: Object.keys(productData),
  });

  return c.json(res);
});

// delete product
product.delete("/:id", async (c) => {
  const id = c.req.param("id");
  await deleteProduct(id);

  const log = c.get("logger") || rootLogger;
  log.info({
    message: "Product deleted",
    event: "product.deleted",
    productId: id,
  });

  return c.json({ message: "Product deleted successfully" }, 201);
});

export default product;
