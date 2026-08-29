import { hashPassword, createToken } from '../_auth.js';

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

  if (!/^[a-z0-9_.-]{3,32}$/.test(username)) {
    return json({ error: 'usuario inválido' }, 400);
  }
  if (password.length < 6) {
    return json({ error: 'contraseña demasiado corta' }, 400);
  }

  const existing = await env.USERS.get(`user:${username}`);
  if (existing) {
    return json({ error: 'exists' }, 409);
  }

  const passwordHash = await hashPassword(password);
  await env.USERS.put(`user:${username}`, JSON.stringify({ passwordHash, createdAt: new Date().toISOString() }));

  const token = await createToken(username, env.JWT_SECRET);
  return json({ token });
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
