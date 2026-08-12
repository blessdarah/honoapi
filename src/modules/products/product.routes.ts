import { Hono } from "hono";
import {
    listProducts,
    createProduct,
    showProduct,
    updateProduct,
    deleteProduct,
} from "./product.actions";
import {
    ProductSchema,
    UpdateProductSchema,
    ProductResponse,
    PaginatedProductsResponse,
} from "./product.schema";
import { validate } from "../../lib/validation/validator";
import { requiresRole } from "../../middleware/requires-role";
import { ok, created, noContent } from "../../lib/response";
import { describeRoute, resolver } from "hono-openapi";
import { paginatedResponse } from "../../lib/pagination/links";

const product = new Hono();

const PRODUCT_FILTER_PARAMETERS = [
    {
        in: "query",
        name: "filter[name]",
        schema: { type: "string" },
        description: "Filter by exact name match",
    },
    {
        in: "query",
        name: "filter[name][like]",
        schema: { type: "string" },
        description: "Filter by case-sensitive partial name match",
    },
    {
        in: "query",
        name: "filter[name][ilike]",
        schema: { type: "string" },
        description: "Filter by case-insensitive partial name match",
    },
    {
        in: "query",
        name: "filter[price]",
        schema: { type: "string" },
        description: "Filter by exact price",
    },
    {
        in: "query",
        name: "filter[price][neq]",
        schema: { type: "string" },
        description: "Filter by price not equal",
    },
    {
        in: "query",
        name: "filter[price][gt]",
        schema: { type: "string" },
        description: "Filter by price greater than",
    },
    {
        in: "query",
        name: "filter[price][gte]",
        schema: { type: "string" },
        description: "Filter by price greater than or equal",
    },
    {
        in: "query",
        name: "filter[price][lt]",
        schema: { type: "string" },
        description: "Filter by price less than",
    },
    {
        in: "query",
        name: "filter[price][lte]",
        schema: { type: "string" },
        description: "Filter by price less than or equal",
    },
    {
        in: "query",
        name: "filter[stock]",
        schema: { type: "string" },
        description: "Filter by exact stock",
    },
    {
        in: "query",
        name: "filter[stock][neq]",
        schema: { type: "string" },
        description: "Filter by stock not equal",
    },
    {
        in: "query",
        name: "filter[stock][gt]",
        schema: { type: "string" },
        description: "Filter by stock greater than",
    },
    {
        in: "query",
        name: "filter[stock][gte]",
        schema: { type: "string" },
        description: "Filter by stock greater than or equal",
    },
    {
        in: "query",
        name: "filter[stock][lt]",
        schema: { type: "string" },
        description: "Filter by stock less than",
    },
    {
        in: "query",
        name: "filter[stock][lte]",
        schema: { type: "string" },
        description: "Filter by stock less than or equal",
    },
    {
        in: "query",
        name: "filter[isPublic]",
        schema: { type: "boolean" },
        description: "Filter by public status",
    },
    {
        in: "query",
        name: "filter[isPublic][neq]",
        schema: { type: "boolean" },
        description: "Filter by public status not equal",
    },
    {
        in: "query",
        name: "filter[createdAt]",
        schema: { type: "string", format: "date-time" },
        description: "Filter by exact createdAt",
    },
    {
        in: "query",
        name: "filter[createdAt][gt]",
        schema: { type: "string", format: "date-time" },
        description: "Filter by createdAt greater than",
    },
    {
        in: "query",
        name: "filter[createdAt][gte]",
        schema: { type: "string", format: "date-time" },
        description: "Filter by createdAt greater than or equal",
    },
    {
        in: "query",
        name: "filter[createdAt][lt]",
        schema: { type: "string", format: "date-time" },
        description: "Filter by createdAt less than",
    },
    {
        in: "query",
        name: "filter[createdAt][lte]",
        schema: { type: "string", format: "date-time" },
        description: "Filter by createdAt less than or equal",
    },
];

product.get(
    "/",
    describeRoute({
        tags: ["Products"],
        summary: "List products",
        operationId: "listProducts",
        parameters: [
            { in: "query", name: "page", schema: { type: "integer" } },
            { in: "query", name: "limit", schema: { type: "integer" } },
            {
                in: "query",
                name: "sort",
                schema: { type: "string", example: "-createdAt,price" },
                description:
                    "Sort by field(s). Prefix with - for descending, + for ascending. Comma-separated for multiple fields.",
            },
            ...PRODUCT_FILTER_PARAMETERS,
        ],
        responses: {
            200: {
                description: "Paginated list of products",
                content: {
                    "application/json": {
                        schema: resolver(PaginatedProductsResponse),
                    },
                },
            },
        },
    }),
    async (c) => {
        const result = await listProducts(
            { db: c.get("db"), logger: c.get("logger") },
            c.req.query(),
        );
        return ok(
            c,
            paginatedResponse(
                result.data,
                result.meta,
                c.req.path,
                c.req.queries(),
            ),
        );
    },
);

product.post(
    "/",
    describeRoute({
        tags: ["Products"],
        summary: "Create a new product (admin only)",
        operationId: "createProduct",
        responses: {
            201: {
                description: "Product created",
                content: {
                    "application/json": { schema: resolver(ProductResponse) },
                },
            },
            403: { description: "Forbidden" },
            422: { description: "Validation error" },
        },
    }),
    // requiresRole("admin"),
    validate(ProductSchema),
    async (c) => {
        const res = await createProduct(
            { db: c.get("db"), logger: c.get("logger") },
            c.req.valid("json") as any,
        );
        return created(c, res);
    },
);

product.get(
    "/:id",
    describeRoute({
        tags: ["Products"],
        summary: "Get product by ID",
        operationId: "getProduct",
        responses: {
            200: {
                description: "Product details",
                content: {
                    "application/json": { schema: resolver(ProductResponse) },
                },
            },
            404: { description: "Product not found" },
        },
    }),
    async (c) => {
        const res = await showProduct(
            { db: c.get("db"), logger: c.get("logger") },
            c.req.param("id") as string,
        );
        return ok(c, res);
    },
);

product.put(
    "/:id",
    describeRoute({
        tags: ["Products"],
        summary: "Update product (admin only)",
        operationId: "updateProduct",
        responses: {
            200: {
                description: "Updated product",
                content: {
                    "application/json": { schema: resolver(ProductResponse) },
                },
            },
            403: { description: "Forbidden" },
            404: { description: "Product not found" },
            422: { description: "Validation error" },
        },
    }),
    // requiresRole("admin"),
    validate(UpdateProductSchema),
    async (c) => {
        const res = await updateProduct(
            { db: c.get("db"), logger: c.get("logger") },
            c.req.param("id") as string,
            c.req.valid("json") as any,
        );
        return ok(c, res);
    },
);

product.delete(
    "/:id",
    describeRoute({
        tags: ["Products"],
        summary: "Delete product (admin only)",
        operationId: "deleteProduct",
        responses: {
            204: { description: "Product deleted" },
            403: { description: "Forbidden" },
            404: { description: "Product not found" },
        },
    }),
    requiresRole("admin"),
    async (c) => {
        await deleteProduct(
            { db: c.get("db"), logger: c.get("logger") },
            c.req.param("id") as string,
        );
        return noContent(c);
    },
);

export default product;
