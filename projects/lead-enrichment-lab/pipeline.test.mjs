import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLead, buildPipeline, toCsv } from './pipeline.mjs';

test('normalizes domains and validates source input', () => {
  assert.equal(normalizeLead({ name:' Demo ', website:'https://www.Example.com/path', email:'TEAM@EXAMPLE.COM' }).domain, 'example.com');
  assert.equal(normalizeLead({ name:'bad', website:'javascript:alert(1)' }), null);
});
test('deduplicates and preserves enrichment', () => {
  const result = buildPipeline([
    { name:'Company', website:'https://example.com' },
    { name:'Company duplicate', website:'https://www.example.com/contact', email:'team@example.com' },
    { name:'Other', website:'https://other.example' },
    { name:'invalid', website:'broken' }
  ]);
  assert.deepEqual(result.stats, {received:4,rejected:1,duplicates:1,unique:2,readyForReview:1});
  assert.equal(result.rows[0].email, 'team@example.com');
  assert.equal(result.rows[1].queue, 'needs-enrichment');
});
test('CSV escapes quotes and spreadsheet formulas', () => {
  const csv = toCsv([{name:'=1+2',website:'https://example.com',domain:'example.com',email:'',source:'test "quoted"',queue:'review'}]);
  assert.ok(csv.includes("\"'=1+2\""));
  assert.ok(csv.includes('"test ""quoted"""'));
});
