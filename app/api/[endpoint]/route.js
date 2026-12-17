import { NextResponse } from 'next/server';
import { HttpError, SESSION_SECONDS, getActor, login, revokeSession } from '../../../server/security.js';
import { readState, updateState } from '../../../server/store.js';
import { mutate, viewFor } from '../../../server/workflow.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const sessionCookie = 'vc_session';
const response = (body, status = 200) => NextResponse.json(body, {
  status,
  headers: { 'Cache-Control': 'private, no-store' },
});

function setCookie(res, request, token, maxAge) {
  res.cookies.set(sessionCookie, token, {
    maxAge, path: '/', sameSite: 'strict', httpOnly: true,
    secure: Boolean(process.env.VERCEL) || request.nextUrl.protocol === 'https:',
  });
  return res;
}

function failure(error) {
  if (error instanceof HttpError) return response({ error: error.message }, error.status);
  console.error('VeriCheck API:', error.message);
  return response({ error: 'Server belum dapat memproses permintaan. Coba lagi.' }, 503);
}

async function readBody(request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' ||
      !request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    throw new HttpError(415, 'Format permintaan tidak didukung.');
  }
  const raw = await request.text();
  if (raw.length > 200_000) throw new HttpError(413, 'Data yang dikirim terlalu besar.');
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'Data permintaan tidak valid.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Data permintaan tidak valid.');
  }
  return body;
}

export async function GET(request, { params }) {
  try {
    const { endpoint } = await params;
    if (endpoint !== 'state') return response({ error: 'Aksi tidak ditemukan.' }, 404);
    const token = request.cookies.get(sessionCookie)?.value;
    if (!token) throw new HttpError(401, 'Silakan masuk terlebih dahulu.');
    const { data, revision } = await readState();
    const actor = getActor(data, token);
    if (String(revision) === request.nextUrl.searchParams.get('revision')) {
      return new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
    }
    return response({ state: viewFor(data, actor, revision) });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request, { params }) {
  try {
    const { endpoint } = await params;
    const token = request.cookies.get(sessionCookie)?.value;
    const body = await readBody(request);

    if (endpoint === 'login') {
      const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
      const { password } = body;
      if (!username || !password) throw new HttpError(400, 'Username dan kata sandi wajib diisi.');
      if (username.length > 80 || typeof password !== 'string' || password.length > 128) {
        throw new HttpError(401, 'Username atau kata sandi salah.');
      }
      const result = await updateState(async (data, revision) => {
        const signedIn = await login(data, username, password);
        if (signedIn.error) return signedIn;
        revokeSession(data, token);
        return { token: signedIn.token, state: viewFor(data, signedIn.actor, revision + 1) };
      });
      if (result.error) return response({ error: result.error }, result.status);
      return setCookie(response({ state: result.state }), request, result.token, SESSION_SECONDS);
    }
    if (endpoint === 'logout') {
      if (token) await updateState(data => ({ unchanged: !revokeSession(data, token) }));
      return setCookie(response({}), request, '', 0);
    }

    if (!token) throw new HttpError(401, 'Silakan masuk terlebih dahulu.');
    const result = await updateState(async (data, revision) => {
      const actor = getActor(data, token);
      const info = await mutate(data, actor, endpoint, body, token);
      return { info, state: info.signedOut ? null : viewFor(data, getActor(data, token), revision + 1) };
    });
    const res = response(result);
    return result.state ? res : setCookie(res, request, '', 0);
  } catch (error) {
    return failure(error);
  }
}
