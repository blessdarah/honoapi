import { Hono } from "hono";
import {
  createProduct,
  getProduct,
  listProducts,
  updateProduct,
  deleteProduct,
} from "./actions";
import { ProductSchema, UpdateProductSchema } from "./product.schema";
import { validate } from "../../lib/validation/validator";
import { requiresRole } from "../../middleware/requires-role";
import { ok, created, paginated, noContent } from "../../lib/response";

const product = new Hono();

function ctx(c: any) {
  return { db: c.get("db"), logger: c.get("logger") };
}

product
  .get("/", async (c) => {
    const result = await listProducts(ctx(c), c.req.query());
    return paginated(c, result.data, result.meta);
  })
  .post("/", requiresRole("admin"), validate(ProductSchema), async (c) => {
    const res = await createProduct(ctx(c), c.req.valid("json"));
    return created(c, res);
  })
  .get("/:id", async (c) => {
    const res = await getProduct(ctx(c), c.req.param("id"));
    return ok(c, res);
  })
  .put(
    "/:id",
    requiresRole("admin"),
    validate(UpdateProductSchema),
    async (c) => {
      const res = await updateProduct(
        ctx(c),
        c.req.param("id"),
        c.req.valid("json"),
      );
      return ok(c, res);
    },
  )
  .delete("/:id", requiresRole("admin"), async (c) => {
    await deleteProduct(ctx(c), c.req.param("id"));
    return noContent(c);
  });

export default product;
