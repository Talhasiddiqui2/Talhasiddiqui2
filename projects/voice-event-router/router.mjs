import { createHmac, timingSafeEqual, createHash } from 'node:crypto';

export function sign(raw, secret) {
  return createHmac('sha256', secret).update(raw).digest('hex');
}

export function createRouter(secret, maxEvents = 1000) {
  if (typeof secret !== 'string' || secret.length < 16) throw new Error('A secret of at least 16 characters is required');
  if (!Number.isSafeInteger(maxEvents) || maxEvents < 1) throw new Error('Invalid maxEvents');
  const processed = new Map();
  return function route(raw, signature) {
    const valid = typeof signature === 'string' && /^[a-f0-9]{64}$/i.test(signature);
    if (!valid || !timingSafeEqual(Buffer.from(sign(raw, secret), 'hex'), Buffer.from(signature, 'hex'))) {
      return { status: 401, body: { error: 'Invalid signature' } };
    }
    let event;
    try { event = JSON.parse(raw); } catch { return { status:400, body:{error:'Invalid JSON'} }; }
    if (!event || typeof event.id !== 'string' || !event.id.trim() || event.type !== 'call.completed' ||
        typeof event.consent !== 'boolean' || !['interested','not_interested','unknown'].includes(event.outcome)) {
      return { status:422, body:{error:'Invalid event schema'} };
    }
    const hash = createHash('sha256').update(raw).digest('hex');
    if (processed.has(event.id)) {
      return processed.get(event.id).hash === hash
        ? { status:200, body:{ ...processed.get(event.id).result, duplicate:true } }
        : { status:409, body:{error:'Event ID already used with a different payload'} };
    }
    if (processed.size >= maxEvents) return {status:503,body:{error:'Demo event store is full'}};
    const result = {
      eventId: event.id,
      action: !event.consent ? 'do-not-contact'
        : event.outcome === 'interested' ? 'human-follow-up'
        : event.outcome === 'unknown' ? 'manual-review' : 'close-lead'
    };
    processed.set(event.id, { hash, result });
    return { status:202, body:result };
  };
}
