export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
}

export interface PaginationParams {
    page: number;
    limit: number;
    offset: number;
}

export interface PaginatedResult<T> {
    data: T[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export type FilterOperator =
    | "eq"
    | "neq"
    | "gt"
    | "gte"
    | "lt"
    | "lte"
    | "like"
    | "ilike"
    | "in"
    | "nin"
    | "isNull"
    | "isNotNull";

export interface FilterCondition {
    field: string;
    operator: FilterOperator;
    value: unknown;
}

export interface SortCondition {
    field: string;
    direction: "asc" | "desc";
}

export interface ListParams {
    pagination: PaginationParams;
    filters: FilterCondition[];
    sort: SortCondition[];
}

export interface FilterAllowlistEntry {
    column: AnyPgColumn;
    allowedOperators?: FilterOperator[];
    transform?: (value: unknown) => unknown;
}

export interface FilterAllowlist {
    [field: string]: FilterAllowlistEntry;
}

import {
    SQL,
    and,
    eq,
    ne,
    gt,
    gte,
    lt,
    lte,
    like,
    ilike,
    inArray,
    isNull,
    isNotNull,
    desc,
    asc,
    SQLWrapper,
    sql,
} from "drizzle-orm";
import { AnyPgColumn } from "drizzle-orm/pg-core";

// Type for query builders that support .where() and .orderBy()
export type QueryBuilder<T = any> = {
    where: (condition: SQL | SQLWrapper) => T;
    orderBy: (...conditions: (SQL | SQLWrapper)[]) => T;
};

export function parsePaginationQuery(
    query: Record<string, string | undefined>,
): PaginationParams {
    const page = Math.max(1, parseInt(query.page || "1", 10) || 1);
    const limit = Math.min(
        100,
        Math.max(1, parseInt(query.limit || "20", 10) || 20),
    );
    return { page, limit, offset: (page - 1) * limit };
}

export function parseListQuery(
    query: Record<string, string | string[] | undefined>,
): ListParams {
    const pagination = parsePaginationQuery(query);
    const filters = parseFilters(query);
    const sort = parseSort(query.sort);
    return { pagination, filters, sort };
}

function parseFilters(
    query: Record<string, string | string[] | undefined>,
): FilterCondition[] {
    const filters: FilterCondition[] = [];

    for (const [key, rawValue] of Object.entries(query)) {
        const match = key.match(/^filter\[([^\]]+)\](?:\[([^\]]+)\])?$/);
        if (!match) continue;

        const [, field, operator = "eq"] = match;
        const value = Array.isArray(rawValue) ? rawValue : rawValue;

        if (value === undefined || value === "") continue;

        if (operator === "in" || operator === "nin") {
            const values = Array.isArray(value) ? value : [value];
            filters.push({
                field,
                operator: operator as FilterOperator,
                value: values.filter(Boolean),
            });
        } else {
            filters.push({
                field,
                operator: operator as FilterOperator,
                value,
            });
        }
    }

    return filters;
}

function parseSort(raw: string | string[] | undefined): SortCondition[] {
    if (!raw) return [];

    const sortFields = Array.isArray(raw) ? raw.join(",") : raw;
    return sortFields.split(",").map((s) => {
        const trimmed = s.trim();
        if (trimmed.startsWith("-")) {
            return { field: trimmed.slice(1), direction: "desc" as const };
        }
        if (trimmed.startsWith("+")) {
            return { field: trimmed.slice(1), direction: "asc" as const };
        }
        return { field: trimmed, direction: "asc" as const };
    });
}

export function applyFilters<T extends QueryBuilder<T>>(
    query: T,
    filters: FilterCondition[],
    allowlist: FilterAllowlist,
): T {
    if (filters.length === 0) return query;

    const conditions: SQL[] = [];

    for (const filter of filters) {
        const allowed = allowlist[filter.field];
        if (!allowed) continue;

        const ops = allowed.allowedOperators ?? [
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
        ];
        if (!ops.includes(filter.operator)) continue;

        const column = allowed.column;
        const value = allowed.transform
            ? allowed.transform(filter.value)
            : filter.value;

        const condition = buildCondition(column, filter.operator, value);
        if (condition) conditions.push(condition);
    }

    return conditions.length > 0 ? query.where(and(...conditions)) : query;
}

function buildCondition(
    column: AnyPgColumn,
    operator: FilterOperator,
    value: unknown,
): SQL | undefined {
    switch (operator) {
        case "eq":
            return eq(column, value);
        case "neq":
            return ne(column, value);
        case "gt":
            return gt(column, value);
        case "gte":
            return gte(column, value);
        case "lt":
            return lt(column, value);
        case "lte":
            return lte(column, value);
        case "like":
            return like(column, `%${value}%`);
        case "ilike":
            return ilike(column, `%${value}%`);
        case "in":
            return inArray(column, value as any[]);
        case "nin":
            return sql`${column} NOT IN ${sql.raw(`(${value})`)}`;
        case "isNull":
            return isNull(column);
        case "isNotNull":
            return isNotNull(column);
    }
}

export function applySort<T extends QueryBuilder<T>>(
    query: T,
    sort: SortCondition[],
    allowlist: FilterAllowlist,
): T {
    if (sort.length === 0) return query;

    const orderBy = sort
        .filter((s) => allowlist[s.field])
        .map((s) =>
            s.direction === "desc"
                ? desc(allowlist[s.field].column)
                : asc(allowlist[s.field].column),
        );

    return orderBy.length > 0 ? query.orderBy(...orderBy) : query;
}

export function buildPaginatedResult<T>(
    data: T[],
    total: number,
    params: PaginationParams,
): PaginatedResult<T> {
    return {
        data,
        meta: {
            page: params.page,
            limit: params.limit,
            total,
            totalPages: Math.ceil(total / params.limit),
        },
    };
}
