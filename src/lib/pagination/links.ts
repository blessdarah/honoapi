export function buildUrl(
  path: string,
  query: Record<string, string | string[]>,
  overrides: Record<string, string>,
): string {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      for (const v of value) params.append(key, v)
    } else {
      params.set(key, value)
    }
  }

  for (const [key, value] of Object.entries(overrides)) {
    params.set(key, value)
  }

  const qs = params.toString()
  return qs ? `${path}?${qs}` : path
}

export function paginatedResponse<T>(
  data: T[],
  meta: { page: number; limit: number; total: number; totalPages: number },
  requestPath: string,
  query: Record<string, string | string[]>,
) {
  return {
    items: data,
    meta: {
      ...meta,
      next:
        meta.page < meta.totalPages
          ? buildUrl(requestPath, query, {
              page: String(meta.page + 1),
              limit: String(meta.limit),
            })
          : null,
      prev:
        meta.page > 1
          ? buildUrl(requestPath, query, {
              page: String(meta.page - 1),
              limit: String(meta.limit),
            })
          : null,
    },
  }
}
