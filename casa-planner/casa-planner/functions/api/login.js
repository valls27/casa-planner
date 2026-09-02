import { verifyPassword, createToken } from '../_auth.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: 'JSON inválido' }, 400);
  }

  const username = (body.username || '').trim().toLowerCase();
  const password = body.password || '';

  const raw = await env.USERS.get(`user:${username}`);
  if (!raw) {
    return json({ error: 'credenciales inválidas' }, 401);
  }
  const user = JSON.parse(raw);
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return json({ error: 'credenciales inválidas' }, 401);
  }

  const token = await createToken(username, env.JWT_SECRET);
  return json({ token });
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
