import { createProblemTypeRegistry } from "hono-problem-details";

export const problems = createProblemTypeRegistry(
  {
    NOT_FOUND: {
      type: "https://api.example.com/problems/not-found",
      status: 404,
      title: "Not Found",
    },
    CONFLICT: {
      type: "https://api.example.com/problems/conflict",
      status: 409,
      title: "Conflict",
    },
    UNAUTHORIZED: {
      type: "https://api.example.com/problems/unauthorized",
      status: 401,
      title: "Unauthorized",
    },
    FORBIDDEN: {
      type: "https://api.example.com/problems/forbidden",
      status: 403,
      title: "Forbidden",
    },
    TOO_MANY_REQUESTS: {
      type: "https://api.example.com/problems/too-many-requests",
      status: 429,
      title: "Too Many Requests",
    },
    INTERNAL_ERROR: {
      type: "https://api.example.com/problems/internal-error",
      status: 500,
      title: "Internal Error",
    },
  },
  { autoCode: true },
);
