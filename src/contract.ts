export type Row = Readonly<{ id: string; name: string }>;
export type Policy = 'fa-id' | 'code-unit' | 'fa-reverse-id';
export type Scenario = 'consistent' | 'code-unit-only' | 'locale-drift' | 'tie-drift';

// Fictional names. Four equal labels deliberately span a four-row page boundary
// in the stable Persian ordering. IDs are unique, immutable record identities.
export const ROWS: readonly Row[] = Object.freeze([
  { id: 'C04', name: 'پروین' },
  { id: 'C12', name: 'سارا' },
  { id: 'C01', name: 'آرمان' },
  { id: 'C10', name: 'ژاله' },
  { id: 'C07', name: 'پروین' },
  { id: 'C09', name: 'زهره' },
  { id: 'C15', name: 'گیتی' },
  { id: 'C03', name: 'بهروز' },
  { id: 'C14', name: 'کیان' },
  { id: 'C06', name: 'پروین' },
  { id: 'C13', name: 'فرهاد' },
  { id: 'C08', name: 'چکامه' },
  { id: 'C05', name: 'پروین' },
  { id: 'C02', name: 'احسان' },
  { id: 'C16', name: 'هانیه' },
  { id: 'C11', name: 'رها' },
]);
const byCodeUnit = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;
const collator = new Intl.Collator('fa-IR', { usage: 'sort', sensitivity: 'base' });
export const locale = collator.resolvedOptions().locale;
export const supported = Intl.Collator.supportedLocalesOf(['fa-IR']).length > 0;
export function orderedRows(rows: readonly Row[], policy: Policy): Row[] {
  return [...rows].sort((a,b) => {
    const byName = policy === 'code-unit' ? byCodeUnit(a.name, b.name) : collator.compare(a.name, b.name);
    const tie = byCodeUnit(a.id, b.id);
    return byName || (policy === 'fa-reverse-id' ? -tie : tie);
  });
}
export type Page = Readonly<{ index: number; offset: number; total: number; policy: Policy; rows: Row[] }>;
export function pagePolicy(scenario: Scenario, page: number): Policy {
  if (scenario === 'code-unit-only') return 'code-unit';
  if (scenario === 'locale-drift' && page >= 1) return 'code-unit';
  if (scenario === 'tie-drift' && page >= 1) return 'fa-reverse-id';
  return 'fa-id';
}
export function readPage(rows: readonly Row[], page: number, pageSize: number, policy: Policy): Page {
  if (!Number.isSafeInteger(page) || page < 0 || !Number.isSafeInteger(pageSize) || pageSize <= 0 ||
      !Number.isSafeInteger(page * pageSize)) throw new RangeError('Invalid page or page size');
  const offset = page * pageSize;
  return { index: page, offset, total: rows.length, policy, rows: orderedRows(rows, policy).slice(offset, offset + pageSize) };
}
export function readScenario(rows: readonly Row[], pageSize: number, scenario: Scenario): Page[] {
  if (!Number.isSafeInteger(pageSize) || pageSize <= 0) throw new RangeError('Invalid page size');
  return Array.from({ length: Math.ceil(rows.length / pageSize) }, (_, index) =>
    readPage(rows, index, pageSize, pagePolicy(scenario, index)));
}
export type Audit = {
  expected: string[];
  actual: string[];
  duplicates: string[];
  missing: string[];
  unexpected: string[];
  mismatches: number[];
  coveragePass: boolean;
  orderPass: boolean;
  pass: boolean;
};
// Independent expected sequence is provided by caller. This checks identity/order,
// not name uniqueness. Two records can legitimately share one displayed name.
export function auditIds(expected: readonly string[], actual: readonly string[]): Audit {
  if (new Set(expected).size !== expected.length) throw new Error('Expected record IDs must be unique');
  const expectedSet = new Set(expected);
  const counts = new Map<string, number>();
  for (const id of actual) counts.set(id, (counts.get(id) ?? 0) + 1);
  const duplicates = [...counts].filter(([,n]) => n > 1).map(([id]) => id);
  const missing = expected.filter(id => !counts.has(id));
  const unexpected = [...counts.keys()].filter(id => !expectedSet.has(id));
  const mismatches = Array.from({ length: Math.max(expected.length, actual.length) }, (_, i) => i)
    .filter(i => expected[i] !== actual[i]);
  const coveragePass = !duplicates.length && !missing.length && !unexpected.length;
  const orderPass = !mismatches.length;
  return { expected: [...expected], actual: [...actual], duplicates, missing, unexpected, mismatches,
    coveragePass, orderPass, pass: coveragePass && orderPass };
}
export function inspectScenario(rows: readonly Row[], pageSize: number, scenario: Scenario) {
  const expectedPages = readScenario(rows, pageSize, 'consistent');
  const actualPages = readScenario(rows, pageSize, scenario);
  const audit = auditIds(expectedPages.flatMap(p => p.rows.map(r => r.id)), actualPages.flatMap(p => p.rows.map(r => r.id)));
  return { expectedPages, actualPages, audit };
}
