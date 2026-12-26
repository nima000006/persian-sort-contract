import test from 'node:test';
import assert from 'node:assert/strict';
import { ROWS, supported, orderedRows, readPage, readScenario, auditIds, inspectScenario, type Row } from '../src/contract.ts';
const EXPECTED = ['C01','C02','C03','C04','C05','C06','C07','C08','C11','C09','C10','C12','C13','C14','C15','C16'];
test('runtime has Persian collation support', () => assert.equal(supported,true));
test('Persian fixture follows independently specified ID ordering', () => assert.deepEqual(orderedRows(ROWS,'fa-id').map(r=>r.id),EXPECTED));
test('same-name records use immutable ID tie-break, not input order', () => {
  const alternate = [...ROWS].reverse();
  assert.deepEqual(orderedRows(alternate,'fa-id').map(r=>r.id),EXPECTED);
});
test('sort does not mutate source array', () => {
  const before = ROWS.map(r=>r.id);
  orderedRows(ROWS,'fa-id'); orderedRows(ROWS,'code-unit');
  assert.deepEqual(ROWS.map(r=>r.id),before);
});
test('consistent Persian sort preserves complete identities and sequence at every supported page size', () => {
  for (const size of [1,3,4,5,8,16,20]) {
    const {audit} = inspectScenario(ROWS,size,'consistent');
    assert.equal(audit.pass,true);
    assert.deepEqual(audit.actual,EXPECTED);
  }
});
test('consistent code-unit sort has complete coverage but violates Persian order', () => {
  const {audit}=inspectScenario(ROWS,4,'code-unit-only');
  assert.equal(audit.coveragePass,true);
  assert.equal(audit.orderPass,false);
  assert.equal(audit.mismatches.length,13);
});
test('locale drift preserves count while repeating C04 and losing C11', () => {
  const {audit}=inspectScenario(ROWS,4,'locale-drift');
  assert.equal(audit.actual.length,16);
  assert.equal(new Set(audit.actual).size,15);
  assert.deepEqual(audit.duplicates,['C04']);
  assert.deepEqual(audit.missing,['C11']);
  assert.equal(audit.pass,false);
});
test('tie-break drift preserves count while losing C07 and repeating C04', () => {
  const {audit}=inspectScenario(ROWS,4,'tie-drift');
  assert.equal(audit.actual.length,16);
  assert.deepEqual(audit.duplicates,['C04']);
  assert.deepEqual(audit.missing,['C07']);
  assert.equal(audit.pass,false);
});
test('Arabic keyboard variants have distinct record identities even when collator compares names equal', () => {
  const fixture:Row[] = [{id:'C02',name:'كیان'},{id:'C01',name:'کیان'}];
  assert.deepEqual(orderedRows(fixture,'fa-id').map(r=>r.id),['C01','C02']);
  assert.equal(inspectScenario(fixture,1,'consistent').audit.pass,true);
});
test('audit detects unexpected record separately from duplicate and missing', () => {
  const result=auditIds(['a','b','c'],['a','a','z']);
  assert.deepEqual(result.duplicates,['a']);
  assert.deepEqual(result.missing,['b','c']);
  assert.deepEqual(result.unexpected,['z']);
  assert.equal(result.pass,false);
});
test('invalid expected IDs reject ambiguous identity contract', () => assert.throws(()=>auditIds(['a','a'],['a']),/unique/));
test('empty arrays pass and trailing omission fails', () => {
  assert.equal(auditIds([],[]).pass,true);
  const a=auditIds(['a','b'],['a']);
  assert.deepEqual(a.mismatches,[1]);
  assert.deepEqual(a.missing,['b']);
});
test('page validates invalid, fractional, and huge offsets', () => {
  for (const [page,size] of [[-1,4],[0,0],[1.5,4],[0,NaN],[Number.MAX_SAFE_INTEGER,4]]) {
    assert.throws(()=>readPage(ROWS,page,size,'fa-id'),RangeError);
  }
  assert.throws(()=>readScenario(ROWS,0,'consistent'),RangeError);
  assert.deepEqual(readPage(ROWS,99,4,'fa-id').rows,[]);
});
test('last partial page exposes true total and remaining record count', () => {
  const page=readPage(ROWS,3,5,'fa-id');
  assert.equal(page.total,16);
  assert.equal(page.offset,15);
  assert.deepEqual(page.rows.map(r=>r.id),['C16']);
});
