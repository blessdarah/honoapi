import { Hono } from "hono";
import { SignupSchema, LoginSchema, UserResponse, RegisterResponse, LoginResponse } from "./auth.schema";
import { validate } from "../../lib/validation/validator";
import { registerUser, loginUser, getProfile } from "./auth.actions";
import { ok, created } from "../../lib/response";
import { describeRoute, describeResponse } from "hono-openapi";

const auth = new Hono();

auth.post("/register",
  describeRoute({
    tags: ["Auth"],
    summary: "Register a new user",
    operationId: "registerUser",
    responses: {
      409: { description: "Account already exists" },
      422: { description: "Validation error" },
    },
  }),
  validate(SignupSchema),
  describeResponse(
    async (c) => {
      const input = c.req.valid("json");
      const user = await registerUser(
        { db: c.get("db"), logger: c.get("logger") },
        input,
      );
      const { password: _, ...userWithoutPassword } = user;
      return created(c, { user: userWithoutPassword });
    },
    {
      201: {
        content: { "application/json": { vSchema: RegisterResponse } },
      },
    },
  ),
);

auth.post("/login",
  describeRoute({
    tags: ["Auth"],
    summary: "Login with email and password",
    operationId: "loginUser",
    responses: {
      401: { description: "Invalid email or password" },
      422: { description: "Validation error" },
    },
  }),
  validate(LoginSchema),
  describeResponse(
    async (c) => {
      const input = c.req.valid("json");
      const { token, user } = await loginUser(
        { db: c.get("db"), logger: c.get("logger") },
        input,
      );
      const { password: _, ...rest } = user;
      return ok(c, { token, user: rest });
    },
    {
      200: {
        content: { "application/json": { vSchema: LoginResponse } },
      },
    },
  ),
);

auth.get("/profile",
  describeRoute({
    tags: ["Auth"],
    summary: "Get current user profile",
    operationId: "getProfile",
    responses: {
      401: { description: "Unauthorized" },
    },
  }),
  describeResponse(
    async (c) => {
      const currentUser = c.get("user");
      const profile = await getProfile(
        { db: c.get("db"), logger: c.get("logger") },
        currentUser.email,
      );
      const { password: _, ...rest } = profile;
      return ok(c, rest);
    },
    {
      200: {
        content: { "application/json": { vSchema: UserResponse } },
      },
    },
  ),
);

export default auth;
