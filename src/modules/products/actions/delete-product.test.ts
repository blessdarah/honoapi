import { it, describe, beforeEach, expect } from "bun:test";
import { resetTestDb } from "../../../test/db";
import { createProduct } from "./create-product";
import { deleteProduct } from "./delete-product";
import { listProducts } from "./list-products";

describe("Delete product tests", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("returns true on successful deletion", async () => {
    // create a product
    const p = await createProduct({
      name: "Test Product",
      price: 29.99,
      stock: 10,
    });

    expect(p.id).toBeString();

    // delete the product
    await deleteProduct(p.id);

    const products = await listProducts();
    expect(products).toBeEmpty();
  });
});
