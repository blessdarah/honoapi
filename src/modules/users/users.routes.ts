import { Hono } from "hono";
import { SignupSchema, LoginSchema } from "./users.schema";
import { validate } from "../../common/error-validator";
import { login } from "./actions/login";
import { createUser } from "./actions/create-user";
import { getUserByEmail } from "./actions/get-user";

const auth = new Hono();

auth.post("/register", validate(SignupSchema), async (c) => {
  const userData = c.req.valid("json");
  const user = await createUser(userData);
  const { password: _, ...userWithoutPassword } = user;
  return c.json({ user: userWithoutPassword }, 201);
});

auth.post("/login", validate(LoginSchema), async (c) => {
  const loginData = c.req.valid("json");
  console.log("user login", loginData);
  const token = await login(loginData);
  return c.json({ token });
});

auth.get("/profile", async (c) => {
  const user = c.get("user");
  const profile = await getUserByEmail(user.email);
  const { password: _, ...rest } = profile;
  return c.json(rest);
});

export default auth;
