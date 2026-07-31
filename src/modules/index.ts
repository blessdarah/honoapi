import authRoutes from "./auth/auth.routes"
import productRoutes from "./products/product.routes"
import adminRoutes from "./admin/admin.routes"

export const moduleRoutes = [
  { path: "/v1/auth", routes: authRoutes },
  { path: "/v1/products", routes: productRoutes },
  { path: "/admin", routes: adminRoutes },
]
