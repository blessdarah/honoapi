import { Context } from "hono";
import { problems } from "../errors/problems";

export type ResourceAction =
    | "create"
    | "list"
    | "read"
    | "update"
    | "delete"
    | "manage"
    | "export";
export type Resource = "product" | "user";

// product:read | product:manage
type Permission = `${Resource}:${ResourceAction}`;

// TODO: - Inject DB here
// User DB to pull user permissions for the given role
// Cache this info for better speed
export const can = (ctx: Context, permission: Permission) => {
    const user = ctx.get("user");
    if (!user) {
        throw problems.create("UNAUTHORIZED", {});
    }

    // get user role from user object
    const role = user.sub;

    // get permissins from db by this role

    const [resource, action] = permission.split(":");
};
