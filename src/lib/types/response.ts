export interface Envelope<T> {
  success: true
  data: T
  meta?: PaginationMeta
}

export interface ErrorBody {
  success: false
  error: {
    code: string
    message: string
    details?: unknown
  }
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
}

export type ApiResponse<T = unknown> = Envelope<T> | ErrorBody
