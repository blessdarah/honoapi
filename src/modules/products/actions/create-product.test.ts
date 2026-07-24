import { describe, it, expect, beforeEach } from "bun:test";
import { createProduct } from "./create-product";
import { resetTestDb } from "../../../test/db";

describe("createProduct", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("creates a product with valid input", async () => {
    const product = await createProduct({
      name: "Test Product",
      price: 29.99,
      stock: 10,
      isPublic: true,
    });

    expect(product.name).toBe("Test Product");
    expect(product.price).toBe("29.99");
    expect(product.stock).toBe("10");
    expect(product.isPublic).toBe(true);
    expect(product.id).toBeDefined();
  });

  it("creates a product with default values", async () => {
    const product = await createProduct({
      name: "Test Product",
      price: 19.99,
    });

    expect(product.stock).toBe("0");
    expect(product.isPublic).toBe(false);
  });
});
