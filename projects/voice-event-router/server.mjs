import { createServer } from 'node:http';
import { createRouter } from './router.mjs';

const secret = process.env.DEMO_WEBHOOK_SECRET;
const route = createRouter(secret);
const server = createServer(async (req, res) => {
  const send = (status, body) => { res.writeHead(status, {'content-type':'application/json'}); res.end(JSON.stringify(body)); };
  if (req.method === 'GET' && req.url === '/health') return send(200, {status:'ok'});
  if (req.method !== 'POST' || req.url !== '/events') return send(404,{error:'Not found'});
  try {
    const chunks = []; let length = 0;
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 64 * 1024) { send(413,{error:'Body too large'}); return; }
      chunks.push(chunk);
    }
    const { status, body } = route(Buffer.concat(chunks), req.headers['x-demo-signature']);
    send(status, body);
  } catch { if (!res.headersSent) send(400,{error:'Request failed'}); }
});
server.listen(Number(process.env.PORT || 3000), '127.0.0.1', () => console.log('Voice event demo running on localhost'));
