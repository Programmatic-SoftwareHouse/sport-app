export type ApiResponse<TData> = {
  success: boolean;
  data: TData;
  message?: string;
  errors?: unknown;
};

export type ApiError = {
  message: string;
  statusCode?: number;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
};

export type PaginatedResponse<TData> = ApiResponse<{
  items: TData[];
  meta: PaginationMeta;
}>;
