/**
 * Reads a paged list until a short page, a page with no new ids (server ignores
 * paging), or the safety cap. Normalization happens per page so one bad row
 * never breaks the whole list.
 */
export async function collectPages<T extends {id: string}>(
  fetchPage: (page: number, perPage: number) => Promise<unknown>,
  normalize: (raw: unknown) => T[],
  {perPage = 50, maxPages = 20}: {perPage?: number; maxPages?: number} = {},
): Promise<{items: T[]; truncated: boolean}> {
  const seen = new Set<string>();
  const items: T[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const rows = normalize(await fetchPage(page, perPage));
    let added = 0;
    for (const row of rows) if (!seen.has(row.id)) { seen.add(row.id); items.push(row); added++; }
    if (rows.length < perPage || added === 0) return {items, truncated: false};
  }
  return {items, truncated: true};
}
