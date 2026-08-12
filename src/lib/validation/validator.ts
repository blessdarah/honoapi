import { validator as honoValidator } from "hono-openapi";
import { standardSchemaProblemHook } from "hono-problem-details/standard-schema";
import type { StandardSchemaV1 } from "@standard-schema/spec";

export const validate = <T extends StandardSchemaV1>(schema: T) =>
    honoValidator("json", schema, standardSchemaProblemHook());
