import { Context } from "hono";
import { problems } from "../errors/problems";

export type ResourceAction =
  "create" | "list" | "read" | "update" | "delete" | "manage" | "export";
export type Resource = "product" | "user";

type Permission = `${Resource}:${ResourceAction}`;

export const can = (ctx: Context, permission: Permission) => {
  const user = ctx.get("user");
  if (!user) {
    throw problems.create("UNAUTHORIZED", {});
  }

  const [resource, action] = permission.split(":");
};
