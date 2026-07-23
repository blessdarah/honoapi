import { vValidator } from "@hono/valibot-validator";
import * as v from "valibot";

// Reusable validator with flat error responses
export const validate = <T extends v.BaseSchema>(schema: T) =>
  vValidator("json", schema, async (result, c) => {
    if (!result.success) {
      const { nested } = v.flatten(result.issues);
      return c.json({ errors: nested }, 422);
    }
  });
