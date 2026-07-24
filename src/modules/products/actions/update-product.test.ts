import { describe, it, expect, beforeEach } from "bun:test";
import { resetTestDb } from "../../../test/db";
import { createProduct } from "./create-product";
import { updateProduct } from "./update-product";
import { listProducts } from "./list-products";

describe("Update product tests", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("returns 404 for nonexistent product", async () => {
    // update the product
    const fakeId = Bun.randomUUIDv7();
    const updated = await updateProduct(fakeId, {
      name: "Updated Product",
    });

    expect(updated).toBeEmpty();
  });

  it("returns newly updated product successful update", async () => {
    // create a product
    const p = await createProduct({
      name: "Test Product",
      price: 29.99,
      stock: 10,
    });

    expect(p.id).toBeString();

    // update the product
    const updated = await updateProduct(p.id, {
      name: "Updated Product",
    });

    expect(updated.name).toBe("Updated Product");

    // ensure no new products were created
    const products = await listProducts();
    expect(products).toHaveLength(1);
    expect(products[0].name).toBe(updated.name);
  });
});
