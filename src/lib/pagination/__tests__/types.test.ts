import { describe, it, expect } from "bun:test";
import {
    parseListQuery,
    applyFilters,
    applySort,
    FilterAllowlist,
} from "../types";
import { products } from "../../../modules/products/product.schema";

// Mock query builder for testing
function createMockQueryBuilder() {
    const conditions: string[] = [];
    const orderBy: string[] = [];
    const builder = {
        where: (condition: any) => {
            conditions.push(String(condition));
            return builder;
        },
        orderBy: (...conditionsArr: any[]) => {
            orderBy.push(...conditionsArr.map(String));
            return builder;
        },
        _conditions: conditions,
        _orderBy: orderBy,
    };
    return builder;
}

describe("parseListQuery", () => {
    it("parses pagination only", () => {
        const result = parseListQuery({ page: "2", limit: "10" });
        expect(result.pagination).toEqual({ page: 2, limit: 10, offset: 10 });
        expect(result.filters).toEqual([]);
        expect(result.sort).toEqual([]);
    });

    it("parses filters with various operators", () => {
        const result = parseListQuery({
            "filter[name]": "ThinkPad",
            "filter[price][gte]": "100",
            "filter[price][lte]": "500",
            "filter[isPublic]": "true",
            "filter[name][like]": "Think",
            "filter[name][ilike]": "think",
        });
        expect(result.filters).toHaveLength(6);
        expect(result.filters).toContainEqual({
            field: "name",
            operator: "eq",
            value: "ThinkPad",
        });
        expect(result.filters).toContainEqual({
            field: "price",
            operator: "gte",
            value: "100",
        });
        expect(result.filters).toContainEqual({
            field: "price",
            operator: "lte",
            value: "500",
        });
        expect(result.filters).toContainEqual({
            field: "isPublic",
            operator: "eq",
            value: "true",
        });
        expect(result.filters).toContainEqual({
            field: "name",
            operator: "like",
            value: "Think",
        });
        expect(result.filters).toContainEqual({
            field: "name",
            operator: "ilike",
            value: "think",
        });
    });

    it("parses in/nin with multiple values", () => {
        // Simulating how Hono's c.req.query() returns array params
        const result = parseListQuery({
            "filter[name][in]": ["ThinkPad", "MacBook"],
            "filter[price][nin]": ["100", "200"],
        });
        expect(result.filters).toHaveLength(2);
        expect(result.filters[0]).toEqual({
            field: "name",
            operator: "in",
            value: ["ThinkPad", "MacBook"],
        });
        expect(result.filters[1]).toEqual({
            field: "price",
            operator: "nin",
            value: ["100", "200"],
        });
    });

    it("parses sort with single field asc/desc", () => {
        const result = parseListQuery({ sort: "name" });
        expect(result.sort).toEqual([{ field: "name", direction: "asc" }]);

        const result2 = parseListQuery({ sort: "-createdAt" });
        expect(result2.sort).toEqual([
            { field: "createdAt", direction: "desc" },
        ]);

        const result3 = parseListQuery({ sort: "+price" });
        expect(result3.sort).toEqual([{ field: "price", direction: "asc" }]);
    });

    it("parses sort with multiple fields", () => {
        const result = parseListQuery({ sort: "-createdAt,price" });
        expect(result.sort).toEqual([
            { field: "createdAt", direction: "desc" },
            { field: "price", direction: "asc" },
        ]);
    });

    it("parses combined pagination + filters + sort", () => {
        const result = parseListQuery({
            page: "2",
            limit: "5",
            "filter[name][ilike]": "book",
            "filter[price][gte]": "100",
            sort: "-createdAt",
        });
        expect(result.pagination).toEqual({ page: 2, limit: 5, offset: 5 });
        expect(result.filters).toHaveLength(2);
        expect(result.sort).toEqual([
            { field: "createdAt", direction: "desc" },
        ]);
    });

    it("ignores unknown query params", () => {
        const result = parseListQuery({ unknown: "value", page: "1" });
        expect(result.pagination.page).toBe(1);
        expect(result.filters).toEqual([]);
        expect(result.sort).toEqual([]);
    });
});

describe("applyFilters", () => {
    const allowlist: FilterAllowlist = {
        name: {
            column: products.name,
            allowedOperators: [
                "eq",
                "neq",
                "gt",
                "gte",
                "lt",
                "lte",
                "like",
                "ilike",
                "in",
                "nin",
                "isNull",
                "isNotNull",
            ],
        },
        price: {
            column: products.price,
            allowedOperators: [
                "eq",
                "neq",
                "gt",
                "gte",
                "lt",
                "lte",
                "in",
                "nin",
                "isNull",
                "isNotNull",
            ],
        },
        isPublic: {
            column: products.isPublic,
            allowedOperators: ["eq", "neq", "isNull", "isNotNull"],
        },
    };

    it("applies eq filter", () => {
        const query = createMockQueryBuilder();
        const filters = [
            { field: "name", operator: "eq" as const, value: "ThinkPad" },
        ];
        const result = applyFilters(query, filters, allowlist);
        expect(result._conditions.length).toBe(1);
    });

    it("applies multiple filters with AND (single where call with combined conditions)", () => {
        const query = createMockQueryBuilder();
        const filters = [
            { field: "name", operator: "eq" as const, value: "ThinkPad" },
            { field: "price", operator: "gte" as const, value: "100" },
        ];
        const result = applyFilters(query, filters, allowlist);
        // and() combines all conditions into one SQL, so only one where() call
        expect(result._conditions.length).toBe(1);
    });

    it("ignores unknown fields", () => {
        const query = createMockQueryBuilder();
        const filters = [
            { field: "unknownField", operator: "eq" as const, value: "value" },
        ];
        const result = applyFilters(query, filters, allowlist);
        expect(result._conditions).toHaveLength(0);
    });

    it("ignores disallowed operators", () => {
        const query = createMockQueryBuilder();
        // gte is not in allowlist for isPublic
        const filters = [
            { field: "isPublic", operator: "gte" as const, value: "100" },
        ];
        const result = applyFilters(query, filters, allowlist);
        expect(result._conditions).toHaveLength(0);
    });

    it("handles isNull and isNotNull", () => {
        const query = createMockQueryBuilder();
        const filters = [
            { field: "name", operator: "isNull" as const, value: true },
            { field: "price", operator: "isNotNull" as const, value: true },
        ];
        const result = applyFilters(query, filters, allowlist);
        // and() combines into single where call
        expect(result._conditions.length).toBe(1);
    });

    it("handles in and nin operators", () => {
        const query = createMockQueryBuilder();
        const filters = [
            { field: "name", operator: "in" as const, value: ["A", "B"] },
            { field: "price", operator: "nin" as const, value: ["100", "200"] },
        ];
        const result = applyFilters(query, filters, allowlist);
        // and() combines into single where call
        expect(result._conditions.length).toBe(1);
    });
});

describe("applySort", () => {
    const allowlist: FilterAllowlist = {
        name: {
            column: products.name,
            allowedOperators: ["eq", "like", "ilike"],
        },
        price: {
            column: products.price,
            allowedOperators: ["eq", "neq", "gt", "gte", "lt", "lte"],
        },
        createdAt: {
            column: products.createdAt,
            allowedOperators: ["eq", "gt", "gte", "lt", "lte"],
        },
    };

    it("applies single field asc", () => {
        const query = createMockQueryBuilder();
        const sort = [{ field: "name", direction: "asc" as const }];
        const result = applySort(query, sort, allowlist);
        expect(result._orderBy.length).toBe(1);
    });

    it("applies single field desc", () => {
        const query = createMockQueryBuilder();
        const sort = [{ field: "createdAt", direction: "desc" as const }];
        const result = applySort(query, sort, allowlist);
        expect(result._orderBy.length).toBe(1);
    });

    it("applies multiple fields", () => {
        const query = createMockQueryBuilder();
        const sort = [
            { field: "createdAt", direction: "desc" as const },
            { field: "price", direction: "asc" as const },
        ];
        const result = applySort(query, sort, allowlist);
        expect(result._orderBy.length).toBe(2);
    });

    it("ignores unknown fields", () => {
        const query = createMockQueryBuilder();
        const sort = [{ field: "unknownField", direction: "asc" as const }];
        const result = applySort(query, sort, allowlist);
        expect(result._orderBy).toHaveLength(0);
    });
});
