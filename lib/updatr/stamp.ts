/* What the site says it carries (app/(updatr)/kit/updatr/version) and how the app compares it with its own (lib/updatr/fresh.ts). Server and client. */

/** An edition as the site names it: which week, which run, when it was written. */
export type Stamp = { year: number; week: number; date?: string; run?: string; updatedAt: string };

export const stampOf = (e: Stamp): Stamp => ({
  year: e.year,
  week: e.week,
  ...(e.date ? { date: e.date } : {}),
  ...(e.run ? { run: e.run } : {}),
  updatedAt: e.updatedAt,
});

/** Is edition `b` newer than `a` (a later week, or the same week written later)? */
export const editionNewer = (a: Stamp, b: Stamp) =>
  b.year * 100 + b.week > a.year * 100 + a.week || (b.year === a.year && b.week === a.week && b.updatedAt > a.updatedAt);

/** Is version `a` newer than `b` (x.y.z)? */
export function versionNewer(a: string, b: string) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0);
  }
  return false;
}
