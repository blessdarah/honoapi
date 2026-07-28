import { vValidator } from "@hono/valibot-validator"
import * as v from "valibot"
import { ValidationError } from "../errors/app-error"
import { errorHandler } from "../errors/handler"

export const validate = <T extends v.BaseSchema>(schema: T) =>
  vValidator("json", schema, async (result, c) => {
    if (!result.success) {
      const { nested } = v.flatten(result.issues)
      const err = new ValidationError(nested)
      return errorHandler(err, c)
    }
  })
