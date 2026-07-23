import { Hono } from "hono";
import { jwt } from "hono/jwt";
import { CreateUserAction } from "./actions/create-user";
import { LoginAction } from "./actions/login";
import { env } from "../../common/config/env";
import { SignupSchema, LoginSchema } from "./users.schema";
import { GetUserAction } from "./actions/get-user";
import { HTTPException } from "hono/http-exception";
import { validate } from "../../common/error-validator";

const auth = new Hono();

// POST /register - create a new user
auth.post("/register", validate(SignupSchema), async (c) => {
  const userData = c.req.valid("json");
  const user = await CreateUserAction.execute(userData);
  const { password: _, ...userWithoutPassword } = user;
  return c.json({ user: userWithoutPassword }, 201);
});

// POST /login - authenticate and return JWT
auth.post("/login", validate(LoginSchema), async (c) => {
  const loginData = c.req.valid("json");
  const token = await LoginAction.execute(loginData);
  return c.json({ token });
});

// GET /profile - protected route, returns current user
auth.get(
  "/profile",
  jwt({ secret: env.JWT_SECRET, alg: "HS256" }),
  async (c) => {
    const payload = c.get("jwtPayload") as {
      sub: string;
      email: string;
      role: string;
    };
    const user = await GetUserAction.execute(payload.sub);
    if (!user) {
      throw new HTTPException(404, { message: "User not found" });
    }

    const { password: _, ...userWithoutPassword } = user;

    return c.json({ user: userWithoutPassword });
  },
);

export default auth;
