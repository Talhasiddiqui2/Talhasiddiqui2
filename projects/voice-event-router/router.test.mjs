import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouter, sign } from './router.mjs';

const secret = 'local-demo-secret-only';
const payload = (overrides={}) => JSON.stringify({id:'evt-1',type:'call.completed',consent:true,outcome:'interested',...overrides});
const call = (route, raw) => route(raw, sign(raw,secret));

test('routes interested leads for human follow-up', () => {
  assert.deepEqual(call(createRouter(secret),payload()),{status:202,body:{eventId:'evt-1',action:'human-follow-up'}});
});
test('consent takes priority over interest', () => {
  assert.equal(call(createRouter(secret),payload({consent:false})).body.action,'do-not-contact');
});
test('rejects tampered signature and invalid schema', () => {
  const route = createRouter(secret);
  assert.equal(route(payload(),'a'.repeat(64)).status,401);
  assert.equal(call(route,payload({consent:'yes'})).status,422);
});
test('deduplicates identical events and rejects conflicting IDs', () => {
  const route = createRouter(secret);
  const raw = payload();
  assert.equal(call(route,raw).status,202);
  assert.equal(call(route,raw).body.duplicate,true);
  assert.equal(call(route,payload({outcome:'unknown'})).status,409);
});
