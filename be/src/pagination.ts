import { z } from 'zod';

export const pageQuery = z.object({
  q: z.string().trim().max(160).default(''),
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  pageSize: z.coerce.number().refine(n => [10, 20, 50].includes(n)).default(20),
});
export function pageResult<T>(items: T[], total: number, page: number, pageSize: number) {
  return { items, total, page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)) };
}
