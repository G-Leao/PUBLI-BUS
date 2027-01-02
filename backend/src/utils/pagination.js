/** Paginação segura: página e limite sempre dentro de uma faixa sã. */
export function normalizePagination(page, limit, { defaultLimit = 50, maxLimit = 100 } = {}) {
  const safePage = Math.min(Math.max(Math.trunc(Number(page)) || 1, 1), 100000);
  const safeLimit = Math.min(
    Math.max(Math.trunc(Number(limit)) || defaultLimit, 1),
    maxLimit,
  );
  return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit, take: safeLimit };
}

export function paginationArgs(page, limit, options) {
  const pg = normalizePagination(page, limit, options);
  return { skip: pg.skip, take: pg.take };
}
