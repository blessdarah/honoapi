import { Hono } from "hono";
import { SignupSchema, LoginSchema } from "./auth.schema";
import { validate } from "../../lib/validation/validator";
import { registerUser, loginUser, getProfile } from "./actions";
import { ok, created } from "../../lib/response";
import { logger as rootLogger } from "../../lib/logger";

const auth = new Hono();

auth.post("/register", validate(SignupSchema), async (c) => {
  const input = c.req.valid("json");
  const user = await registerUser({ db: c.get("db") }, input);
  const { password: _, ...userWithoutPassword } = user;

  const log = c.get("logger") || rootLogger;
  log.info({
    message: "User registered",
    event: "user.registered",
    userId: user.id,
    email: user.email,
  });

  return created(c, { user: userWithoutPassword });
});

auth.post("/login", validate(LoginSchema), async (c) => {
  const input = c.req.valid("json");
  const { token, user } = await loginUser({ db: c.get("db") }, input);

  const log = c.get("logger") || rootLogger;
  log.info({
    message: "User logged in",
    event: "user.login",
    email: input.email,
  });
  const { password: _, ...rest } = user;

  return ok(c, {
    token,
    user: rest,
  });
});

auth.get("/profile", async (c) => {
  const currentUser = c.get("user");
  const profile = await getProfile({ db: c.get("db") }, currentUser.email);
  const { password: _, ...rest } = profile;
  return ok(c, rest);
});

export default auth;
