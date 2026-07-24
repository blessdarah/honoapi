import { describe, it, expect, beforeEach } from "bun:test";
import { listProducts } from "./list-products";
import { createProduct } from "./create-product";
import { resetTestDb } from "../../../test/db";

describe("listProducts", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("returns empty array when no products exist", async () => {
    const products = await listProducts();
    expect(products).toEqual([]);
  });

  it("returns all products", async () => {
    await createProduct({ name: "Product 1", price: 10, stock: 10 });
    await createProduct({ name: "Product 2", price: 20, stock: 10 });

    const products = await listProducts();

    expect(products).toHaveLength(2);
    expect(products[0].name).toBe("Product 1");
    expect(products[1].name).toBe("Product 2");
  });
});
