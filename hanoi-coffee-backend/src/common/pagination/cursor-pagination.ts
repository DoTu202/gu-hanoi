export const DEFAULT_PAGE_SIZE = 20;

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

// Prisma args for one page keyed by a unique `id`: fetch one extra row to know
// whether another page exists. Pair with an `orderBy` that ends in `id` so the
// order is stable when the leading sort key has ties.
export function cursorPageArgs<TCursor>(
  limit: number,
  cursor: TCursor | undefined,
) {
  return {
    take: limit + 1,
    ...(cursor !== undefined && { cursor: { id: cursor }, skip: 1 }),
  };
}

export function toCursorPage<T>(
  rows: T[],
  limit: number,
  getCursor: (row: T) => string,
): CursorPage<T> {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return {
    items,
    nextCursor: hasMore ? getCursor(items[items.length - 1]) : null,
  };
}
