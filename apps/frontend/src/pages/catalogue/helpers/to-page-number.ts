const FIRST_PAGE = 1;

export function toPageNumber(value: string | null): number {
  const page = Number(value);

  return Number.isInteger(page) && page >= FIRST_PAGE ? page : FIRST_PAGE;
}
