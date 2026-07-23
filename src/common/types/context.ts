export interface JwtUser {
  sub: string;
  email: string;
  role: string;
}

declare module "hono" {
  interface ContextVariableMap {
    user: JwtUser;
  }
}
