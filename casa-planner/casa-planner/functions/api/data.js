import { verifyToken, getBearerToken } from '../_auth.js';

async function authenticate(context) {
  const token = getBearerToken(context.request);
  const username = await verifyToken(token, context.env.JWT_SECRET);
  return username; // null si no es válido
}

export async function onRequestGet(context) {
  const username = await authenticate(context);
  if (!username) return json({ error: 'no autorizado' }, 401);

  const raw = await context.env.APPDATA.get(`data:${username}`);
  const data = raw ? JSON.parse(raw) : null;
  return json({ data });
}

export async function onRequestPut(context) {
  const username = await authenticate(context);
  if (!username) return json({ error: 'no autorizado' }, 401);

  let body;
  try {
    body = await context.request.json();
  } catch (e) {
    return json({ error: 'JSON inválido' }, 400);
  }
  if (!body || typeof body.data !== 'object') {
    return json({ error: 'falta "data"' }, 400);
  }

  await context.env.APPDATA.put(`data:${username}`, JSON.stringify(body.data));
  return json({ ok: true });
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
