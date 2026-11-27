export const PAGE_SIZE = 10;
export function paginate<T>(rows: readonly T[], requestedPage: string | number | null, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(requestedPage)) || 1));
  return { page, pages, rows: rows.slice((page - 1) * size, page * size) };
}
