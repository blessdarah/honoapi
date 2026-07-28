export const specConfig = {
  documentation: {
    info: { title: "HonoAPI", version: "1.0.0" },
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } as const,
      },
    },
  },
}
